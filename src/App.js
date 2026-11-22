import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import "./styles/app.css";
function App() {
  
  return (
    <div className="App"> 
      <Navbar/>
      <div id="main_part">
        <div className="main_form_part">
          <div className="main_form">
            <h1>Начни готовиться к экзаменам прямо сейчас!</h1>
            <input></input>
            <input></input>
            <input></input>
            <button >Оставить заявку</button>
          </div>
        </div>
      </div>
      <Footer/>
    </div>
  );
}

export default App;