import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';

/**
 * Kid-friendly dialogs (SweetAlert2), themed to the app's grape/Fredoka look via the
 * `.swal2-*` overrides in style.css. Replaces the browser's native confirm()/prompt(),
 * which look out of place and can't be styled. Everything else still uses setStatus().
 */

const GRAPE = '#6C4AB6';

// Shared look so every dialog matches the toolbar buttons.
const kidSwal = Swal.mixin({
  buttonsStyling: true,
  confirmButtonColor: GRAPE,
  cancelButtonColor: '#9a93b8',
  reverseButtons: true,
  customClass: { popup: 'kid-swal' },
});

/** Yes/no confirmation. Resolves true only when the user taps the confirm button. */
export async function confirmKid(opts: {
  title: string;
  text?: string;
  confirm?: string;
  cancel?: string;
}): Promise<boolean> {
  const res = await kidSwal.fire({
    title: opts.title,
    text: opts.text,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: opts.confirm ?? 'Yes',
    cancelButtonText: opts.cancel ?? 'No',
  });
  return res.isConfirmed;
}

/** Single text input. Resolves the entered string, or null if cancelled/dismissed. */
export async function promptKid(opts: {
  title: string;
  value?: string;
  confirm?: string;
  cancel?: string;
}): Promise<string | null> {
  const res = await kidSwal.fire({
    title: opts.title,
    input: 'text',
    inputValue: opts.value ?? '',
    inputAttributes: { autocapitalize: 'off', autocorrect: 'off' },
    showCancelButton: true,
    confirmButtonText: opts.confirm ?? 'Save',
    cancelButtonText: opts.cancel ?? 'Cancel',
  });
  return res.isConfirmed ? (res.value ?? '') : null;
}
