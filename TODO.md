# TODO: Move Inline Styles to External CSS

## Overview
Remove inline `style="display: none;"` from HTML files and add corresponding CSS rules to `frontend/css/components.css` to hide verification forms by default.

## Steps
- [x] Add CSS rules to `frontend/css/components.css` for hiding verification forms
- [x] Remove inline style from `frontend/login.html`
- [x] Remove inline style from `frontend/signup.html`
- [x] Remove inline style from `backend/staticfiles/login.html`
- [x] Remove inline style from `backend/staticfiles/signup.html`
- [x] Verify that forms are hidden by default and can be shown via JavaScript

## Additional Tasks: Fix Registration Issues

## Overview
Fix registration issues by ensuring proper error handling in frontend to display specific validation errors from backend.

## Steps
- [x] Update `frontend/js/utils.js` to parse and throw specific error messages from backend responses
- [x] Update `frontend/js/auth-signup.js` to display specific error messages instead of generic "registration failed"
- [x] Test registration with curl to ensure backend returns proper error messages
- [x] Verify frontend shows specific errors (e.g., password too common, username exists)
