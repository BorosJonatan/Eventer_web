import { Link, Route, Routes } from 'react-router';

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<div>Kezdőlap</div>} />
      </Routes>
    </>
  );
}
