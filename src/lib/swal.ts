'use client';

import Swal from 'sweetalert2';

const baseTheme = {
  background: '#101d1d',
  color: '#edf2f2',
  confirmButtonColor: '#c9a45c',
  cancelButtonColor: '#233b3b'
};

export const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3200,
  timerProgressBar: true,
  background: '#132828',
  color: '#edf2f2',
  iconColor: '#c9a45c'
});

export function showSuccessToast(title: string) {
  return Toast.fire({ icon: 'success', title });
}

export function showErrorAlert(title: string, text?: string) {
  return Swal.fire({
    ...baseTheme,
    icon: 'error',
    title,
    text: text || 'An unexpected error occurred.',
    confirmButtonText: 'OK'
  });
}

export function showWarningAlert(title: string, text: string) {
  return Swal.fire({
    ...baseTheme,
    icon: 'warning',
    title,
    text,
    confirmButtonText: 'OK'
  });
}

export async function showConfirmDelete(title: string, text: string): Promise<boolean> {
  const result = await Swal.fire({
    ...baseTheme,
    icon: 'warning',
    title,
    text,
    showCancelButton: true,
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#1f3636',
    confirmButtonText: 'Yes, delete',
    cancelButtonText: 'Cancel',
    reverseButtons: true
  });
  return result.isConfirmed;
}
