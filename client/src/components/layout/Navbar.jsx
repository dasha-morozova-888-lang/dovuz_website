import React, { useState } from 'react';
import { Link, useNavigate } from "react-router-dom";
import "../../styles/navbar.css";
import logoImg from "../../items/LOGO1.png";
import { useAuth } from "../../context/AuthContext";
import NotificationBell from "../common/NotificationBell";

const Navbar = ({ user }) => {
    const [isCatalogOpen, setIsCatalogOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const navigate = useNavigate();
    const { logout } = useAuth();

    const handleLogout = () => {
        localStorage.removeItem("dovuz_token"); 
        logout(); 
        navigate("/login"); 
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            navigate(`/catalog?search=${encodeURIComponent(searchQuery.trim())}`);
        }
    };

    return (
        <div className='navbar_back'>
            <div className='navbar_left'>
                <Link to="/">
                    <img src={logoImg} alt="Логотип ДОВУЗ" className='menu_img' />
                </Link>
                <div className='catalog_wrapper'>
                    <button 
                        type='button'
                        className={`catalog_btn ${isCatalogOpen ? 'active' : ''}`} 
                        onClick={() => setIsCatalogOpen(!isCatalogOpen)}
                    >
                        <span className={`burger_icon ${isCatalogOpen ? 'active' : ''}`}>
                            <span></span>
                            <span></span>
                            <span></span>
                        </span>
                        <span className='menu_items'>Все курсы</span>
                    </button>
                    {isCatalogOpen && (
                        <div className='catalog_dropdown'>
                            <Link to="/catalog?category=oge" onClick={() => setIsCatalogOpen(false)}>Подготовка к ОГЭ</Link>
                            <Link to="/catalog?category=ege" onClick={() => setIsCatalogOpen(false)}>Подготовка к ЕГЭ</Link>
                            <Link to="/catalog?category=olymp" onClick={() => setIsCatalogOpen(false)}>Олимпиады</Link>
                        </div>
                    )}
                </div>
                <Link to="/catalog?type=trainers" className="menu_items">Тренажёры</Link>
                <Link to="/about" className="menu_items">О нас</Link>
            </div>

            <div className="navbar_right">
                <form onSubmit={handleSearch}>
                    <input
                        type="text"
                        className="search_input"
                        placeholder="Поиск курса..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </form>

                {user ? (
                    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <NotificationBell user={user} />
                        <Link to="/dashboard" className="btn_login">
                            Кабинет
                        </Link>
                        <button onClick={handleLogout} className="btn_login" style={{ cursor: "pointer" }}>
                            Выйти
                        </button>
                    </div>
                ) : (
                    <Link to="/login" className="btn_login">
                        Войти
                    </Link>
                )}
            </div>
        </div>
    );
};

export default Navbar;
