import React from 'react';

import ThemedModal from './ThemedModal';
import type { ModalType } from '../AppModal';

interface Props {
  visible: boolean;
  type: ModalType;
  title: string;
  message: string;
  onClose: () => void;
  onConfirm?: () => void;
  buttonText?: string;
}

/**
 * Drop-in replacement for `AppModal` with the exact same props and behaviour
 * (the button calls `onClose()` and then `onConfirm()` if given; default label "OK",
 * as in AppModal), drawn in the Today style. `AppModal` itself is unchanged because
 * the protected Today screen uses it.
 */
const ThemedAppModal: React.FC<Props> = ({ visible, type, title, message, onClose, onConfirm, buttonText = 'OK' }) => (
  <ThemedModal
    visible={visible}
    type={type}
    title={title}
    message={message}
    primaryLabel={buttonText}
    onPrimary={() => {
      onClose();
      if (onConfirm) {
        onConfirm();
      }
    }}
    onRequestClose={onClose}
  />
);

export default ThemedAppModal;
