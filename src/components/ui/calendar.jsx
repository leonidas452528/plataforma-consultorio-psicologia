import React from 'react';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/dist/style.css';

// Wrapper that forwards props to DayPicker from react-day-picker v9.
// Dashboard expects a Calendar component with props: initialFocus, mode, defaultMonth, selected, onSelect, numberOfMonths, locale
export function Calendar(props) {
  return (
    <div>
      <DayPicker {...props} />
    </div>
  );
}

export default Calendar;
