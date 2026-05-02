const iconProps = {
  width: 15, height: 15, viewBox: '0 0 24 24',
  fill: 'none', stroke: 'currentColor', strokeWidth: 1.75,
  strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
};

const icons = {
  dashboard: (
    <svg {...iconProps}>
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  ),
  'balance-sheet': (
    <svg {...iconProps}>
      <path d="M12 3v18" />
      <path d="M6 7h12" />
      <path d="M3 12l3-5 3 5" />
      <path d="M15 12l3-5 3 5" />
    </svg>
  ),
  advisor: (
    <svg {...iconProps}>
      <path d="M21 12a8 8 0 1 1-3.2-6.4" />
      <path d="M21 4v5h-5" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  ),
  tools: (
    <svg {...iconProps}>
      <path d="M14.7 6.3a4 4 0 0 0 5 5L16 15.3l-7.3 7.3a2.1 2.1 0 0 1-3-3L13 12.3z" />
      <path d="M14.7 6.3 18 3l3 3-3.3 3.3" />
    </svg>
  ),
};

export default function Navigation({ currentPage, onNavigate, profileName }) {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'balance-sheet', label: 'Balance Sheet' },
    { id: 'advisor', label: 'Advisor' },
    { id: 'tools', label: 'Tools' },
  ];

  return (
    <nav className="border-b border-rule bg-surface-1">
      <div className="mx-auto max-w-[1080px] px-6 flex items-center justify-between">
        <div className="flex gap-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`relative py-4 text-sm font-medium tracking-wide transition-colors inline-flex items-center gap-2 whitespace-nowrap
                ${currentPage === tab.id ? 'text-accent-gold' : 'text-ink-3 hover:text-ink-1'}`}
            >
              <span className="shrink-0">{icons[tab.id]}</span>
              {tab.label}
              {currentPage === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-gold" />
              )}
            </button>
          ))}
        </div>
        {profileName && (
          <span className="text-xs text-ink-3 font-mono">{profileName}</span>
        )}
      </div>
    </nav>
  );
}
