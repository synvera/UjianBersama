import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const DashboardLayout: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const adminMenus = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/master-data', label: 'Master Data', icon: Database },
    { to: '/admin/penugasan', label: 'Penugasan Guru', icon: UserCheck },
    { to: '/admin/siswa', label: 'Data Siswa', icon: Users },
    { to: '/admin/mata-ujian', label: 'Info Mata Ujian', icon: BookOpen },
    {
      to: '/admin/pelaksanaan',
      label: 'Pelaksanaan & Kode',
      icon: ClipboardCheck,
    },
    { to: '/admin/monitoring', label: 'Monitoring Real-Time', icon: Activity },
    { to: '/admin/hasil', label: 'Hasil & Ekspor .xlsx', icon: FileSpreadsheet },
  ];

  // Sesuai SSOT Bagian 8.2 (D): Guru TIDAK memiliki menu Hasil Ujian / Monitoring / Ekspor
  const guruMenus = [
    { to: '/guru', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/guru/mata-ujian', label: 'Mata Ujian', icon: BookOpen },
  ];

  const menus = user?.role === 'ADMIN' ? adminMenus : guruMenus;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-badge">UB</div>
          <div>
            <h2>UjianBersama</h2>
            <span className="role-pill">{user?.role}</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {menus.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <strong>{user?.nama}</strong>
            <span>@{user?.username}</span>
          </div>
          <button className="btn-logout" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <h1>{title}</h1>
        </header>
        <div className="page-body">{children}</div>
      </main>
    </div>
  );
};