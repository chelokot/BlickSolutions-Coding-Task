import { useEffect, useState } from "react";
import { createItem, deleteItem, fetchItems, updateItem } from "./api";
import "./App.css";
import type { ShoppingItem } from "./types";

type Summary = {
  totalCount: number;
  boughtCount: number;
  pendingCount: number;
  progressPercent: number;
  progressLabel: string;
  statusText: string;
};

const formatCountLabel = (count: number): string => {
  if (count === 0) {
    return "No items yet";
  }
  if (count === 1) {
    return "1 item";
  }
  return `${count} items`;
};

const getProgressLabel = (loading: boolean, totalCount: number, boughtCount: number): string => {
  if (loading) {
    return "Fetching items";
  }
  if (totalCount === 0) {
    return "Ready when you are";
  }
  return `${boughtCount} of ${totalCount} bought`;
};

const buildSummary = (items: ShoppingItem[], loading: boolean): Summary => {
  const totalCount = items.length;
  let boughtCount = 0;

  for (const item of items) {
    if (item.bought) {
      boughtCount += 1;
    }
  }

  const pendingCount = totalCount - boughtCount;
  let progressPercent = 0;
  if (totalCount > 0) {
    progressPercent = Math.round((boughtCount / totalCount) * 100);
  }

  const progressLabel = getProgressLabel(loading, totalCount, boughtCount);
  let statusText = formatCountLabel(totalCount);
  if (loading) {
    statusText = "Loading...";
  }

  return {
    totalCount,
    boughtCount,
    pendingCount,
    progressPercent,
    progressLabel,
    statusText,
  };
};

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }
  return fallback;
};

const isAbortError = (error: unknown): boolean => {
  if (!(error instanceof Error)) {
    return false;
  }
  return error.name === "AbortError";
};

function App() {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [nameInput, setNameInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [pendingById, setPendingById] = useState<Record<string, true>>({});

  const summary = buildSummary(items, loading);
  const trimmedName = nameInput.trim();
  const isReadyToAdd = !loading && !isCreating && trimmedName.length > 0;

  useEffect(() => {
    const controller = new AbortController();

    const loadItems = async (): Promise<void> => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const data = await fetchItems(controller.signal);
        if (controller.signal.aborted) {
          return;
        }
        setItems(data);
      } catch (error: unknown) {
        if (controller.signal.aborted || isAbortError(error)) {
          return;
        }
        setErrorMessage(getErrorMessage(error, "Failed to load items"));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadItems();

    return () => {
      controller.abort();
    };
  }, []);

  const setPending = (id: string): void => {
    setPendingById((previous) => ({ ...previous, [id]: true }));
  };

  const clearPending = (id: string): void => {
    setPendingById((previous) => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
  };

  const isPending = (id: string): boolean => Boolean(pendingById[id]);

  const handleAdd = async (): Promise<void> => {
    if (loading || isCreating) {
      return;
    }

    if (trimmedName.length === 0) {
      setErrorMessage("Please enter a product name.");
      return;
    }

    setIsCreating(true);
    setErrorMessage(null);
    try {
      const item = await createItem(trimmedName);
      setItems((previous) => [item, ...previous]);
      setNameInput("");
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error, "Failed to add item"));
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggle = async (item: ShoppingItem): Promise<void> => {
    if (isPending(item._id)) {
      return;
    }

    setPending(item._id);
    setErrorMessage(null);
    try {
      const updated = await updateItem(item._id, !item.bought);
      setItems((previous) =>
        previous.map((entry) => {
          if (entry._id === updated._id) {
            return updated;
          }
          return entry;
        })
      );
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error, "Failed to update item"));
    } finally {
      clearPending(item._id);
    }
  };

  const handleDelete = async (id: string): Promise<void> => {
    if (isPending(id)) {
      return;
    }

    setPending(id);
    setErrorMessage(null);
    try {
      await deleteItem(id);
      setItems((previous) => previous.filter((entry) => entry._id !== id));
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error, "Failed to delete item"));
    } finally {
      clearPending(id);
    }
  };

  let addButtonLabel = "Add";
  if (isCreating) {
    addButtonLabel = "Adding...";
  }

  let listContent: JSX.Element;
  if (loading) {
    listContent = <p className="list-placeholder">Loading your list...</p>;
  } else if (items.length === 0) {
    listContent = (
      <p className="list-placeholder">No items yet. Add your first product above.</p>
    );
  } else {
    listContent = (
      <ul className="items">
        {items.map((item) => {
          const pending = isPending(item._id);
          let itemNameClass = "item-name";
          if (item.bought) {
            itemNameClass = "item-name bought";
          }

          return (
            <li className="item" key={item._id}>
              <label className="item-label">
                <input
                  checked={item.bought}
                  className="item-checkbox"
                  disabled={pending}
                  onChange={() => {
                    void handleToggle(item);
                  }}
                  type="checkbox"
                />
                <span className={itemNameClass}>{item.name}</span>
              </label>
              <button
                className="ghost-button"
                type="button"
                disabled={pending}
                onClick={() => {
                  void handleDelete(item._id);
                }}
              >
                Delete
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  let errorContent: JSX.Element | null = null;
  if (errorMessage) {
    errorContent = (
      <p className="error" role="alert">
        {errorMessage}
      </p>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-top">
          <p className="eyebrow">Blick Shopping</p>
          <span className="status-pill">{summary.statusText}</span>
        </div>
        <h1>Shopping List</h1>
        <p className="subtitle">
          Add products, mark them as bought, and keep your list fresh.
        </p>
        <div className="summary-row">
          <div className="summary-card">
            <span className="summary-value">{summary.boughtCount}</span>
            <span className="summary-label">Bought</span>
          </div>
          <div className="summary-card">
            <span className="summary-value">{summary.pendingCount}</span>
            <span className="summary-label">To buy</span>
          </div>
        </div>
      </header>
      <main className="panel">
        <div className="panel-header">
          <div>
            <h2>Items</h2>
            <p className="panel-subtitle">Check items off as you shop.</p>
          </div>
          <div className="progress">
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${summary.progressPercent}%` }} />
            </div>
            <span className="progress-label">{summary.progressLabel}</span>
          </div>
        </div>
        <form
          className="input-row"
          onSubmit={(event) => {
            event.preventDefault();
            void handleAdd();
          }}
        >
          <input
            aria-label="Product name"
            className="item-input"
            placeholder="Add a product (e.g., Butter)"
            type="text"
            value={nameInput}
            onChange={(event) => setNameInput(event.currentTarget.value)}
          />
          <button className="add-button" type="submit" disabled={!isReadyToAdd}>
            {addButtonLabel}
          </button>
        </form>
        <div className="list">{listContent}</div>
        {errorContent}
      </main>
      <footer className="credit">
        Daniel Kozak · Coding Task for BlickSolutions Full-Stack Developer position
      </footer>
    </div>
  );
}

export default App;
