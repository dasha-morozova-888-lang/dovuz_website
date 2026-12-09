import time
import statistics
import urllib.request
import urllib.error
import concurrent.futures

URL = "http://127.0.0"
TOTAL_REQUESTS = 500   # Общее количество запросов
CONCURRENCY = 50       # Количество одновременных виртуальных пользователей

def send_request(req_id):
    start_t = time.perf_counter()
    try:
        with urllib.request.urlopen(URL, timeout=10) as resp:
            resp.read()
            elapsed_ms = (time.perf_counter() - start_t) * 1000
            return resp.status, elapsed_ms
    except Exception:
        elapsed_ms = (time.perf_counter() - start_t) * 1000
        return 500, elapsed_ms

if __name__ == "__main__":
    print(f"Запуск нагрузочного тестирования: {TOTAL_REQUESTS} запросов ({CONCURRENCY} потоков)...")
    t_begin = time.perf_counter()

    with concurrent.futures.ThreadPoolExecutor(max_workers=CONCURRENCY) as executor:
        results = list(executor.map(send_request, range(TOTAL_REQUESTS)))

    total_sec = time.perf_counter() - t_begin
    ok_times = [ms for code, ms in results if code == 200]
    errors = len(results) - len(ok_times)

    print("\n--- РЕЗУЛЬТАТЫ НАГРУЗОЧНОГО ТЕСТИРОВАНИЯ ---")
    print(f"Всего отправлено запросов: {TOTAL_REQUESTS}")
    print(f"Успешно обработано (200 OK): {len(ok_times)} (Ошибок: {errors})")
    print(f"Общее время теста: {total_sec:.2f} сек")
    print(f"Пропускная способность (RPS): {TOTAL_REQUESTS / total_sec:.1f} запр./сек")
    if ok_times:
        print(f"Минимальное время отклика: {min(ok_times):.1f} мс")
        print(f"Среднее время отклика: {statistics.mean(ok_times):.1f} мс")
        print(f"Максимальное время отклика: {max(ok_times):.1f} мс")
