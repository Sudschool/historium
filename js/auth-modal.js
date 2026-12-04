import { createAuthMotion } from './auth-motion.js?v=20261204-5';

(() => {
      const dialog = document.getElementById('historium-auth-dialog');
      if (!dialog) return;
      const card = dialog.querySelector('.auth-card');
      let opener;
      let submitting = false;
      const motion = createAuthMotion(card, () => {
        card.querySelectorAll('[aria-pressed="true"].auth-toggle').forEach(button => showPassword(button, false));
      });

      function showPassword(button, visible) {
        const input = document.getElementById(button.getAttribute('aria-controls'));
        input.type = visible ? 'text' : 'password';
        button.setAttribute('aria-pressed', String(visible));
        button.title = visible ? 'Приховати пароль' : 'Показати пароль';
      }

      document.addEventListener('click', event => {
        const link = event.target.closest('a[href]');
        if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const url = new URL(link.href, location.href);
        if (url.origin !== location.origin || !url.pathname.endsWith('/auth/login.html')) return;
        event.preventDefault();
        if (dialog.open) return;
        opener = link;
        dialog.showModal();
        motion.reset('login');
        card.querySelector('#auth-login-email').focus({preventScroll:true});
      });
      function closeDialog() { if (!submitting) dialog.close(); }
      dialog.querySelector('.historium-auth-close').addEventListener('click', closeDialog);
      dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });
      dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(); });
      dialog.addEventListener('close', () => {
        if (dialog.open) return;
        card.querySelectorAll('form').forEach(form => {
          form.reset();
          form.querySelectorAll('.auth-error,.auth-status').forEach(el => el.textContent = '');
          form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
        });
        card.querySelectorAll('.auth-toggle').forEach(button => showPassword(button,false));
        motion.reset('login');
        opener?.focus();
      });
      card.querySelectorAll('[data-auth-target]').forEach(button => {
        button.addEventListener('click', () => {
          if (!submitting) motion.animate(button.dataset.authTarget);
        });
        button.disabled = false;
      });

      card.querySelectorAll('.auth-toggle').forEach(button => {
        button.addEventListener('click', () => showPassword(button, button.getAttribute('aria-pressed') === 'false'));
      });

      function fieldError(field, password) {
        if (field.name === 'name' && !field.value.trim()) return 'Введіть ім’я.';
        if (field.type === 'email' && !field.validity.valid) return 'Введіть коректну адресу електронної пошти.';
        if (field.name === 'password_confirmation') {
          if (!field.value) return 'Повторіть пароль.';
          if (field.value !== password.value) return 'Паролі мають збігатися.';
        }
        if (field.name === 'password') {
          if (!field.value) return 'Введіть пароль.';
          if (field.minLength > 0 && field.value.length < field.minLength) return 'Введіть щонайменше 12 символів.';
        }
        return '';
      }

      function setFieldError(field, message) {
        document.getElementById(`${field.id}-error`).textContent = message;
        if (message) field.setAttribute('aria-invalid', 'true');
        else field.removeAttribute('aria-invalid');
      }

      card.querySelectorAll('[data-auth-form]').forEach(form => {
        const fields = Array.from(form.querySelectorAll('.auth-field input'));
        const password = form.elements.namedItem('password');
        const confirmation = form.elements.namedItem('password_confirmation');
        const status = form.querySelector('.auth-status');

        form.addEventListener('input', event => {
          const field = event.target;
          if (!fields.includes(field)) return;
          status.textContent = '';
          if (field.hasAttribute('aria-invalid')) setFieldError(field, fieldError(field, password));
          if (field === password && confirmation?.hasAttribute('aria-invalid')) {
            setFieldError(confirmation, fieldError(confirmation, password));
          }
        });

        form.addEventListener('submit', async event => {
          event.preventDefault();
          if (submitting || motion.moving || form.closest('[data-auth-panel]').inert) return;
          status.textContent = '';
          let firstInvalid;
          for (const field of fields) {
            const message = fieldError(field, password);
            setFieldError(field, message);
            if (message && !firstInvalid) firstInvalid = field;
          }
          if (firstInvalid) {
            event.preventDefault();
            firstInvalid.focus();
            return;
          }

          const button = form.querySelector('.auth-submit');
          submitting = true;
          button.disabled = true;
          card.querySelectorAll('[data-auth-target]').forEach(b => b.disabled = true);
          try { const {submitAuth} = await import('./auth.js'); await submitAuth(form, status); }
          catch { status.textContent = 'Не вдалося виконати запит. Перевірте налаштування Supabase та з’єднання.'; }
          finally { submitting = false; button.disabled = false; card.querySelectorAll('[data-auth-target]').forEach(b => b.disabled = false); }
        });

        form.noValidate = true;
        form.querySelector('.auth-submit').disabled = false;
      });
    })();
