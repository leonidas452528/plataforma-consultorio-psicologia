import React from 'react';

// Minimal popover helpers to satisfy the Dashboard imports.
// These are lightweight and don't implement full accessibility or positioning features.
// They simply provide the same API surface used in the Dashboard component.

export function Popover({ children }) {
  return <div className="relative inline-block">{children}</div>;
}

export function PopoverTrigger({ children, asChild }) {
  // If asChild is true, render the child directly (so the child handles events/styles)
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children);
  }

  return <button type="button">{children}</button>;
}

export function PopoverContent({ children, className = '', align = 'start' }) {
  // align can be 'start' or 'end' — map to simple CSS helper classes
  const alignClass = align === 'end' ? 'right-0' : 'left-0';
  return (
    <div className={`absolute z-50 mt-2 ${alignClass} ${className}`}>
      {children}
    </div>
  );
}

export default Popover;
