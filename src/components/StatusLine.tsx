import type { StatusMessage } from '../logic/status';

interface StatusLineProps {
  mode: string;
  message: StatusMessage;
}

/**
 * Mode plus turn or result (F8). Only the message is in the live region, so
 * screen readers hear each change once without the mode repeated (N5, AC12).
 */
export function StatusLine({ mode, message }: StatusLineProps) {
  return (
    <div className="status">
      <p className="status__mode">{mode}</p>
      <p className="status__message" role="status" aria-live="polite">
        {message.text}
        {message.thinking && (
          <span className="thinking-dots" aria-hidden="true">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        )}
      </p>
    </div>
  );
}
