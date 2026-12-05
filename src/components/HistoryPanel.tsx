import {
  formatExpressionForDisplay,
  type HistoryItem,
} from '../utils/calculatorEngine';

interface HistoryPanelProps {
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onClear: () => void;
}

export function HistoryPanel({
  history,
  onSelect,
  onClear,
}: HistoryPanelProps) {
  return (
    <aside className="history-panel" aria-label="Calculation history">
      <div className="history-header">
        <h2>History</h2>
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

      {history.length === 0 ? (
        <p className="history-empty">No calculations yet.</p>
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
