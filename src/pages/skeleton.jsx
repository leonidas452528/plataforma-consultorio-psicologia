import React from 'react';

/**
 * Un componente de esqueleto para mostrar un estado de carga.
 * Utiliza una animación de pulso suave y un color de fondo neutro.
 * @param {object} props - Propiedades del componente, incluyendo `className`.
 */
export function Skeleton({ className, ...props }) {
  // Combina las clases base con las que se pasan como props.
  const combinedClassName = `animate-pulse rounded-md bg-muted ${className || ''}`;

  return <div className={combinedClassName.trim()} {...props} />;
}