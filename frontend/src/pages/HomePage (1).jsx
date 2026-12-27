import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { UserCircle, LogOut } from 'lucide-react';
import { logoutUser } from '../redux/userSlice';
import LazyBook from '../components/common/LazyBook';
import BookIntro from '../components/common/BookIntro';
import { loadSeries } from '../utils/seriesCache';
import { DEFAULT_COVER_IMAGE } from '../utils/config';

export default function HomePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentUser } = useSelector((state) => state.user);
  const hasUser = Object.keys(currentUser || {}).length > 0;

  // טוענים את הספרייה ברקע, כדי שעמוד הספרייה יהיה מוכן מהר ככל האפשר
  useEffect(() => { loadSeries().catch(() => {}); }, []);

  const handleLogout = () => {
    dispatch(logoutUser());
    window.location.reload();
  };

  return (
    <section className="relative h-screen w-full overflow-hidden bg-slate-900" dir="rtl">
      <BookIntro />
      <img
        src="/books.webp"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        onError={(e) => {
          if (e.currentTarget.src !== DEFAULT_COVER_IMAGE) e.currentTarget.src = DEFAULT_COVER_IMAGE;
        }}
      />
      <div className="absolute inset-0 bg-black/60" />

      {/* סרגל משתמש */}
      <div className="absolute top-6 right-6 left-6 z-30 flex gap-4 items-center">
        {hasUser ? (
          <>
            <div className="flex items-center gap-2 text-white bg-white/10 px-4 py-2 rounded-lg border border-white/20 backdrop-blur-md shadow-lg">
              <UserCircle size={20} className="text-amber-400" />
              <span className="font-medium text-sm md:text-base">שלום, {currentUser.name || 'משתמש'}</span>
              {currentUser.role === 'admin' && <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-amber-700 text-white">מנהל</span>}
            </div>
            <button onClick={handleLogout} className="site-btn site-btn-light">
              <LogOut size={16} /> התנתקות
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="site-btn site-btn-light">
              התחברות
            </Link>
            <Link to="/register" className="site-btn">
              הרשמה
            </Link>
          </>
        )}
      </div>

      {/* כותרת, עיגול התקדמות וכפתור כניסה */}
      <div className="relative h-full flex flex-col items-center justify-center text-center px-6 z-20 gap-6">
        <div className="rise-1">
          <h1 className="text-6xl md:text-7xl lg:text-8xl font-black text-white drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] leading-tight" style={{ fontFamily: 'Frank Ruhl Libre, serif' }}>
            מאגר קבצים
          </h1>
          <p className="text-amber-400 text-lg md:text-2xl mt-4 font-medium drop-shadow-md">סדרות, גליונות ומאמרים</p>
        </div>

        <LazyBook width={Math.min(420, window.innerWidth - 32)} height={Math.round(Math.min(230, window.innerHeight * 0.28))} loop />

        <button
          onClick={() => navigate('/series')}
          className="site-btn site-btn-big rise-3"
        >
          כניסה לאוסף המלא
        </button>
      </div>
    </section>
  );
}
