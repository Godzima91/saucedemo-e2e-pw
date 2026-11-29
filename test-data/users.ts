/**
 * Public demo accounts published on the saucedemo.com login page.
 * These are not secrets: the site shows them to every visitor.
 */
export const PASSWORD = 'secret_sauce';

export const USERS = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
  problem: 'problem_user',
  performanceGlitch: 'performance_glitch_user',
  error: 'error_user',
  visual: 'visual_user',
} as const;

/** Users that are expected to log in successfully. */
export const VALID_USERS = [
  USERS.standard,
  USERS.problem,
  USERS.performanceGlitch,
  USERS.error,
  USERS.visual,
] as const;

export const LOGIN_ERRORS = {
  usernameRequired: 'Epic sadface: Username is required',
  passwordRequired: 'Epic sadface: Password is required',
  invalidCredentials: 'Epic sadface: Username and password do not match any user in this service',
  lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
  protectedRoute: (path: string) =>
    `Epic sadface: You can only access '${path}' when you are logged in.`,
} as const;
