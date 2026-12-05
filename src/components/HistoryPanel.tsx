import {
  formatExpressionForDisplay,
  type HistoryItem,
} from '../utils/calculatorEngine';

interface HistoryPanelProps {
  history: HistoryItem[];
  loading?: boolean;
  syncError?: string | null;
  onSelect: (item: HistoryItem) => void;
  onClear: () => void;
}

export function HistoryPanel({
  history,
  loading = false,
  syncError = null,
  onSelect,
  onClear,
}: HistoryPanelProps) {
  return (
    <aside className="history-panel" aria-label="Calculation history">
      <div className="history-header">
        <div>
          <h2>History</h2>
          <p className="history-meta">Synced across devices · Stored 24h</p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            className="history-clear-btn"
            onClick={onClear}
            aria-label="Clear calculation history"
          >
            Clear
          </button>
        )}
      </div>

      {syncError && (
        <p className="history-sync-error" role="alert">
          {syncError}
        </p>
      )}

      {loading ? (
        <p className="history-empty">Syncing history...</p>
      ) : history.length === 0 ? (
        <p className="history-empty">No calculations in the last 24 hours.</p>
      ) : (
        <ul className="history-list">
          {history.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="history-item"
                onClick={() => onSelect(item)}
                aria-label={`Reuse calculation ${item.expression} equals ${item.result}`}
              >
                <span className="history-expression">
                  {formatExpressionForDisplay(item.expression)}
                </span>
                <span className="history-result">= {item.result}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
