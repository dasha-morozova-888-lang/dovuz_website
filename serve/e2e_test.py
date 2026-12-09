import time
import pytest
from playwright.sync_api import sync_playwright

BASE_UI = "http://localhost:3000"
UNIQUE_EMAIL = f"e2e_student_{int(time.time())}@test.ru"


def test_full_e2e_flow():
    with sync_playwright() as p:
        # headless=False позволяет наглядно видеть в браузере, как робот кликает кнопки
        browser = p.chromium.launch(headless=False, slow_mo=400)
        context = browser.new_context()
        page = context.new_page()

        print("\nШаг 1. Проверка валидации короткого пароля при регистрации...")
        page.goto(f"{BASE_UI}/login")
        page.get_by_text("Регистрация").click()
        page.fill('input[placeholder="Иванов"]', "Тестов")
        page.fill('input[placeholder="Иван"]', "Алексей")
        page.fill('input[placeholder="+7 (999) 123-45-67"]', "+79991112233")
        page.fill('input[placeholder="example@mail.ru"]', UNIQUE_EMAIL)
        page.fill('input[type="password"]', "123")  # слишком короткий пароль (< 6)
        page.click('button[type="submit"]')

        # Убеждаемся, что остались на странице /login (регистрация заблокирована)
        assert "/login" in page.url

        print("Шаг 2. Успешная регистрация слушателя с валидным паролем...")
        page.fill('input[type="password"]', "Dovuz2026!")
        page.click('button[type="submit"]')
        page.wait_for_url(f"{BASE_UI}/dashboard", timeout=5000)
        assert "Кабинет" in page.content()

        print("Шаг 3. Подача заявки на курс из каталога...")
        page.goto(f"{BASE_UI}/catalog")
        page.once("dialog", lambda dialog: dialog.accept())  # нажимаем ОК в alert
        page.locator("button:has-text('Подать заявку')").first.click()
        page.wait_for_timeout(1000)

        print("Шаг 4. Проверка защиты прав доступа (попытка зайти в админку под учеником)...")
        page.goto(f"{BASE_UI}/admin")
        page.wait_for_timeout(500)
        # Охранник ProtectedRoute должен выбросить ученика из /admin
        assert "/admin" not in page.url

        print("Шаг 5. Вход под Администратором и зачисление ученика в группу...")
        page.evaluate("localStorage.clear()")
        page.goto(f"{BASE_UI}/login")
        page.fill('input[placeholder="example@mail.ru"]', "admin2@test.ru")
        page.fill('input[type="password"]', "123456")
        page.click('button[type="submit"]')
        page.wait_for_url(f"{BASE_UI}/dashboard", timeout=5000)

        # Находим заявку нашего нового ученика и нажимаем «Зачислить в группу»
        page.once("dialog", lambda dialog: dialog.accept())
        page.locator("button:has-text('Зачислить в группу')").first.click()
        page.wait_for_timeout(1000)

        print("Шаг 6. Проверка появления курса в кабинете ученика...")
        page.evaluate("localStorage.clear()")
        page.goto(f"{BASE_UI}/login")
        page.fill('input[placeholder="example@mail.ru"]', UNIQUE_EMAIL)
        page.fill('input[type="password"]', "Dovuz2026!")
        page.click('button[type="submit"]')
        page.wait_for_url(f"{BASE_UI}/dashboard", timeout=5000)

        # Проверяем, что появилась кнопка «Продолжить» у зачисленного курса
        assert page.locator("button:has-text('Продолжить'), a:has-text('Продолжить')").count() > 0
        print("\nВсе E2E-сценарии успешно пройдены!")

        browser.close()
