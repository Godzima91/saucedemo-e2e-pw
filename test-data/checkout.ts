export type Customer = {
  firstName: string;
  lastName: string;
  postalCode: string;
};

export const CUSTOMER: Customer = {
  firstName: 'John',
  lastName: 'Doe',
  postalCode: '10001',
};

/** Site applies 8% tax to the item total. */
export const TAX_RATE = 0.08;

export const CHECKOUT_INFO = {
  payment: 'SauceCard #31337',
  shipping: 'Free Pony Express Delivery!',
  completeHeader: 'Thank you for your order!',
  completeText:
    'Your order has been dispatched, and will arrive just as fast as the pony can get there!',
} as const;

export const CHECKOUT_ERRORS = {
  firstNameRequired: 'Error: First Name is required',
  lastNameRequired: 'Error: Last Name is required',
  postalCodeRequired: 'Error: Postal Code is required',
} as const;

export const money = (value: number) => `$${value.toFixed(2)}`;
