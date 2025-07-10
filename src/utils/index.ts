export type Success<T> = {
  data: T;
  error: null;
};

export type Error<E> = {
  data: null;
  error: E;
};

export type Result<T, E> = Success<T> | Error<E>;
