import React from "react";
import logoImg from "../items/LOGO1.png";
import "../styles/footer.css"

const Footer = () => {
    return(
    <div className="footer_back">
        <img src={logoImg} alt="Логотип ДОВУЗ" className='menu_img'/>
    </div>
    );
}
export default Footer;