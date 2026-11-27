import Footer from "./components/layout/Footer";
import Navbar from "./components/layout/Navbar";
import MainWeb from "./components/MainWeb"
import "./styles/app.css";
function App() {
  
  return (
    <div className="App"> 
      <Navbar/>
      <div id="main_part">
        <div className="main_form_part">
          <form className="main_form">
            <h1>Начни готовиться к экзаменам прямо сейчас!</h1>
            <div id="form_inputs">
              <input placeholder="ФИО"></input>
              <select defaultValue="">
                <option value="" disabled hidden>В каком ты классе?</option>
                <option value="8">8 класс</option>
                <option value="9">9 класс</option>
                <option value="10">10 класс</option>
                <option value="11">11 класс</option>
              </select>
              <input placeholder="Email" type="email"></input>
              <button className="btn_application">Оставить заявку</button>
            </div>
          </form>
        </div>
      </div>
      <MainWeb/>
      <Footer/>
    </div>
  );
}

export default App;