import type { Player } from '../logic/game';

/** X is two crossing strokes, O is a ring: same stroke, told apart by shape (N4). */
export function Mark({ mark }: { mark: Player }) {
  return (
    <svg
      className={`mark mark--${mark.toLowerCase()}`}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      {mark === 'X' ? (
        <>
          <line x1="22" y1="22" x2="78" y2="78" />
          <line x1="78" y1="22" x2="22" y2="78" />
        </>
      ) : (
        <circle cx="50" cy="50" r="29" />
      )}
    </svg>
  );
}
