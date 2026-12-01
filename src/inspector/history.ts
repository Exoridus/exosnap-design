/** A transaction is one user gesture, even when it produces many intermediate values. */
export class History<T> {
  current: T;
  private past: T[] = [];
  private future: T[] = [];
  private transaction: T | undefined;
  private transactionFuture: T[] | undefined;
  constructor(initial: T) {
    this.current = initial;
  }
  get canUndo() {
    return (
      this.past.length > 0 ||
      (this.transaction !== undefined &&
        JSON.stringify(this.transaction) !== JSON.stringify(this.current))
    );
  }
  get canRedo() {
    return this.future.length > 0;
  }
  begin() {
    if (this.transaction === undefined) {
      this.transaction = this.current;
      this.transactionFuture = this.future;
    }
  }
  set(value: T) {
    if (JSON.stringify(value) === JSON.stringify(this.current)) return this.current;
    if (this.transaction === undefined) this.past = [...this.past.slice(-99), this.current];
    this.current = value;
    this.future = [];
    return value;
  }
  commit() {
    if (
      this.transaction !== undefined &&
      JSON.stringify(this.transaction) !== JSON.stringify(this.current)
    ) {
      this.past = [...this.past.slice(-99), this.transaction];
    }
    this.transaction = undefined;
    this.transactionFuture = undefined;
    return this.current;
  }
  /** Escape and pointer cancellation abandon only this gesture, including its redo invalidation. */
  cancel() {
    if (this.transaction !== undefined) {
      this.current = this.transaction;
      this.future = this.transactionFuture ?? [];
    }
    this.transaction = undefined;
    this.transactionFuture = undefined;
    return this.current;
  }
  undo() {
    this.commit();
    const previous = this.past.pop();
    if (previous !== undefined) {
      this.future.push(this.current);
      this.current = previous;
    }
    return this.current;
  }
  redo() {
    const next = this.future.pop();
    if (next !== undefined) {
      this.past.push(this.current);
      this.current = next;
    }
    return this.current;
  }
}
