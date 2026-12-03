import RedBlackApp from './components/RedBlackApp';

function App() {
  return (
    <RedBlackApp
      dataUrl={`${import.meta.env.BASE_URL}conan-data.json`}
      appearancesUrl={`${import.meta.env.BASE_URL}appearances.json`}
    />
  );
}

export default App;
