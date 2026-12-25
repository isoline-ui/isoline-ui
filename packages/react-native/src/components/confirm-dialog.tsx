import type * as React from 'react';

import { Button } from './button.tsx';
import { Dialog, DialogActions } from './dialog.tsx';
import { Text } from './text.tsx';

export interface ConfirmDialogProps {
  visible: boolean;
  /** The question, such as “Delete this list?”. */
  title: string;
  /** What goes and what stays. */
  message?: string;
  /** Names the action, such as “Delete”, rather than “Yes” or “OK”. */
  confirmLabel: string;
  cancelLabel: string;
  /** For what cannot be taken back: the action takes the error colour and no haptic tick. */
  destructive?: boolean;
  /** While the action runs: it shows as busy, and nothing closes the dialog. */
  loading?: boolean;
  /** One button above the other, for labels too long to share a row. */
  stacked?: boolean;
  /** Runs the action. Closing the dialog, at once or once it is done, is the app's. */
  onConfirm: () => void;
  /** Cancel, a tap beside the dialog, Android's Back and the accessibility escape. */
  onCancel: () => void;
  /** Between the message and the actions: an error, or something to decide first. */
  children?: React.ReactNode;
}

/** A question before something happens, in the app's own look instead of the system's alert. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  loading = false,
  stacked = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const cancel = (
    <Button
      key="cancel"
      variant="ghost"
      label={cancelLabel}
      disabled={loading}
      onPress={onCancel}
    />
  );
  const confirm = (
    <Button
      key="confirm"
      variant={destructive ? 'destructive' : 'default'}
      haptic={!destructive}
      label={confirmLabel}
      loading={loading}
      onPress={onConfirm}
    />
  );
  return (
    <Dialog visible={visible} dismissible={!loading} onClose={onCancel}>
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
      {message ? <Text>{message}</Text> : null}
      {children}
      <DialogActions stacked={stacked}>
        {stacked ? [confirm, cancel] : [cancel, confirm]}
      </DialogActions>
    </Dialog>
  );
}
