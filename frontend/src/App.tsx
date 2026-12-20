import { Component, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Checker from './pages/Checker';
import Learn from './pages/Learn';
import Drones from './pages/Drones';
import Login from './pages/Login';
import Builds from './pages/Builds';

function Stub({ title }: { title: string }) {
  return (
    <div className="page">
      <h1 className="h-page">{title}</h1>
      <p className="muted">Сторінка в розробці.</p>
    </div>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="page">
          <h1 className="h-page">Виникла помилка відображення</h1>
          <p className="muted" style={{ margin: '12px 0 20px' }}>{this.state.message || 'Спробуйте оновити сторінку.'}</p>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.reload();
            }}
          >
            Оновити сторінку
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="catalog" element={<Catalog />} />
          <Route path="checker" element={<Checker />} />
          <Route path="drones" element={<Drones />} />
          <Route path="login" element={<Login />} />
          <Route path="builds" element={<Builds />} />
          <Route path="learn" element={<Learn />} />
          <Route path="*" element={<Stub title="Сторінку не знайдено" />} />
        </Route>
      </Routes>
    </ErrorBoundary>
  );
}
