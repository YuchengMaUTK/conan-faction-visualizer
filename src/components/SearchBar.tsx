interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export default function SearchBar({
  searchQuery,
  onSearchChange,
}: SearchBarProps) {
  return (
    <div style={styles.container} data-testid="search-bar">
      <input
        type="text"
        placeholder="搜索角色..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        style={styles.input}
        aria-label="搜索角色"
        onFocus={(e) => {
          e.currentTarget.style.borderColor = 'var(--accent)';
          e.currentTarget.style.boxShadow = '0 0 0 2px rgba(94,106,210,0.15)';
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = 'var(--border-standard)';
          e.currentTarget.style.boxShadow = 'none';
        }}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    gap: 10,
    flex: 1,
  },
  input: {
    flex: 1,
    height: 36,
    padding: '0 12px',
    borderRadius: 6,
    border: '1px solid var(--border-standard)',
    fontSize: 14,
    outline: 'none',
    background: 'var(--bg-surface)',
    color: 'var(--text-primary)',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
    fontFamily: "'Inter Variable', Inter, 'Noto Sans SC', system-ui, sans-serif",
  },
};
