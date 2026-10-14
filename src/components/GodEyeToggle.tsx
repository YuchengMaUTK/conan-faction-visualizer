interface GodEyeToggleProps {
  godEyeMode: boolean;
  onToggle: () => void;
}

export default function GodEyeToggle({ godEyeMode, onToggle }: GodEyeToggleProps) {
  return (
    <button
      data-testid="god-eye-toggle"
      style={{
        ...styles.button,
        ...(godEyeMode ? styles.active : styles.inactive),
      }}
      onClick={onToggle}
    >
      <span style={styles.icon}>{godEyeMode ? '◆' : '●'}</span>
      <span style={styles.label}>
        {godEyeMode ? '上帝视角' : '表世界'}
      </span>
    </button>
  );
}

/* ── Styles ── */

const styles: Record<string, React.CSSProperties> = {
  button: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 16px',
    borderRadius: 9999,
    border: '1px solid transparent',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 510,
    transition: 'all 0.2s ease',
    width: '100%',
    justifyContent: 'center',
  },
  active: {
    background: 'rgba(94, 106, 210, 0.15)',
    borderColor: 'var(--accent)',
    color: 'var(--accent)',
    boxShadow: '0 0 0 1px var(--accent)',
  },
  inactive: {
    background: 'var(--border-subtle)',
    borderColor: 'var(--border-standard)',
    color: 'var(--text-tertiary)',
  },
  icon: {
    fontSize: 12,
    lineHeight: 1,
  },
  label: {
    lineHeight: 1,
  },
};
