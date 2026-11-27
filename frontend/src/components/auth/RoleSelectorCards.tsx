import React from 'react';
import { Role } from '../../types';
import { BikeIcon, CheckCircleIcon, ShoppingBagIcon, StoreIcon } from './AuthIcons';

// Restrict public self-registration strictly to non-privileged roles.
// ADMIN accounts cannot be created through public registration.
export type PublicRegistrationRole = Exclude<Role, 'ADMIN'>;

interface RoleOption {
  value: PublicRegistrationRole;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const PUBLIC_ROLE_OPTIONS: RoleOption[] = [
  {
    value: 'CUSTOMER',
    title: 'Customer',
    description: 'Order fresh meals from local kitchens and track deliveries live.',
    icon: <ShoppingBagIcon size={20} />,
  },
  {
    value: 'RESTAURANT_OWNER',
    title: 'Restaurant',
    description: 'List your restaurant, manage menus, and fulfill incoming orders.',
    icon: <StoreIcon size={20} />,
  },
  {
    value: 'DELIVERY_PARTNER',
    title: 'Delivery Partner',
    description: 'Pick up orders nearby and deliver warm food across your city.',
    icon: <BikeIcon size={20} />,
  },
];

interface RoleSelectorCardsProps {
  value: PublicRegistrationRole;
  onChange: (role: PublicRegistrationRole) => void;
  disabled?: boolean;
}

export const RoleSelectorCards: React.FC<RoleSelectorCardsProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  return (
    <div className="auth-field">
      <div className="auth-label-row">
        <span id="role-group-label" className="auth-label">
          I want to join as
        </span>
      </div>

      <div
        className="role-cards-grid"
        role="radiogroup"
        aria-labelledby="role-group-label"
      >
        {PUBLIC_ROLE_OPTIONS.map((option) => {
          const isSelected = value === option.value;
          return (
            <label
              key={option.value}
              className={`role-select-card ${isSelected ? 'is-selected' : ''} ${
                disabled ? 'is-disabled' : ''
              }`}
            >
              <input
                type="radio"
                name="foodflowRole"
                value={option.value}
                checked={isSelected}
                onChange={() => onChange(option.value)}
                disabled={disabled}
                className="sr-only"
              />
              <span className="role-card-icon">{option.icon}</span>
              <span className="role-card-content">
                <span className="role-card-title">{option.title}</span>
                <span className="role-card-desc">{option.description}</span>
              </span>
              <span className="role-card-check" aria-hidden="true">
                {isSelected && <CheckCircleIcon size={18} />}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
};
