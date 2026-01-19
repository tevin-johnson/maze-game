import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Maze from './Maze';

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Maze />} />
                {/* Placeholder for Flip route since it's referenced in Maze */}
                <Route path="/Flip" element={<div className="min-h-screen bg-[#181818] p-8 text-white text-center"><h1>Flip Game (Coming Soon)</h1></div>} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
