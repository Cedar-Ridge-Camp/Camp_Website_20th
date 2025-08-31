/**
 * Accessible form components with proper ARIA attributes
 * Handles labels, errors, hints, and screen reader announcements
 */
'use client';

import { ReactNode, useId, useState, InputHTMLAttributes, TextareaHTMLAttributes } from 'react';

// Form field wrapper with proper associations
interface FormFieldProps {
  children: ReactNode;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
}

export function FormField({ 
  children, 
  label, 
  required = false, 
  error, 
  hint, 
  className = '' 
}: FormFieldProps) {
  const fieldId = useId();
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  
  // Build aria-describedby from available descriptions
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`form-field ${className}`}>
      <label 
        htmlFor={fieldId} 
        className={`form-label ${required ? 'required' : ''}`}
      >
        {label}
        {required && (
          <span className="sr-only"> (required)</span>
        )}
      </label>
      
      {hint && (
        <div id={hintId} className="form-hint">
          {hint}
        </div>
      )}
      
      {/* Clone children and add accessibility props */}
      <div className="mt-1">
        {typeof children === 'object' && children !== null && 'type' in children
          ? cloneElementWithA11yProps(children, {
              id: fieldId,
              'aria-describedby': describedBy,
              'aria-invalid': error ? 'true' : 'false',
              'aria-required': required
            })
          : children
        }
      </div>
      
      {error && (
        <div 
          id={errorId} 
          className="form-error" 
          role="alert"
          aria-live="polite"
        >
          {error}
        </div>
      )}
    </div>
  );
}

// Helper to clone React elements with additional props
function cloneElementWithA11yProps(element: any, props: Record<string, any>) {
  if (typeof element === 'object' && element !== null && 'type' in element) {
    // Simple object cloning for React elements
    return { ...element, props: { ...element.props, ...props } };
  }
  return element;
}

// Text input with accessibility features
interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'aria-describedby'> {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  inputClassName?: string;
}

export function TextInput({ 
  label, 
  required = false, 
  error, 
  hint, 
  className = '',
  inputClassName = '',
  ...inputProps 
}: TextInputProps) {
  return (
    <FormField label={label} required={required} error={error} hint={hint} className={className}>
      <input
        type="text"
        className={`form-input ${inputClassName}`}
        {...inputProps}
      />
    </FormField>
  );
}

// Email input with validation
interface EmailInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id' | 'aria-describedby'> {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  inputClassName?: string;
}

export function EmailInput({ 
  label, 
  required = false, 
  error, 
  hint = 'We\'ll never share your email address',
  className = '',
  inputClassName = '',
  ...inputProps 
}: EmailInputProps) {
  return (
    <FormField label={label} required={required} error={error} hint={hint} className={className}>
      <input
        type="email"
        autoComplete="email"
        className={`form-input ${inputClassName}`}
        {...inputProps}
      />
    </FormField>
  );
}

// Phone input with formatting
interface PhoneInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id' | 'aria-describedby'> {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  inputClassName?: string;
}

export function PhoneInput({ 
  label, 
  required = false, 
  error, 
  hint = 'Include area code, e.g., (555) 123-4567',
  className = '',
  inputClassName = '',
  ...inputProps 
}: PhoneInputProps) {
  return (
    <FormField label={label} required={required} error={error} hint={hint} className={className}>
      <input
        type="tel"
        autoComplete="tel"
        className={`form-input ${inputClassName}`}
        {...inputProps}
      />
    </FormField>
  );
}

// Textarea with character count
interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'aria-describedby'> {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  maxLength?: number;
  showCharCount?: boolean;
  textareaClassName?: string;
}

export function Textarea({ 
  label, 
  required = false, 
  error, 
  hint, 
  maxLength,
  showCharCount = false,
  className = '',
  textareaClassName = '',
  value = '',
  onChange,
  ...textareaProps 
}: TextareaProps) {
  const [charCount, setCharCount] = useState(String(value).length);
  
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCharCount(e.target.value.length);
    onChange?.(e);
  };

  const charCountHint = showCharCount && maxLength 
    ? `${charCount}/${maxLength} characters`
    : undefined;
  
  const combinedHint = [hint, charCountHint].filter(Boolean).join(' • ');

  return (
    <FormField 
      label={label} 
      required={required} 
      error={error} 
      hint={combinedHint} 
      className={className}
    >
      <textarea
        className={`form-input ${textareaClassName}`}
        maxLength={maxLength}
        value={value}
        onChange={handleChange}
        {...textareaProps}
      />
    </FormField>
  );
}

// Select dropdown with proper accessibility
interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps extends Omit<InputHTMLAttributes<HTMLSelectElement>, 'id' | 'aria-describedby'> {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  options: SelectOption[];
  placeholder?: string;
  selectClassName?: string;
}

export function Select({ 
  label, 
  required = false, 
  error, 
  hint, 
  options,
  placeholder = 'Please select...',
  className = '',
  selectClassName = '',
  ...selectProps 
}: SelectProps) {
  return (
    <FormField label={label} required={required} error={error} hint={hint} className={className}>
      <select className={`form-input ${selectClassName}`} {...selectProps}>
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option 
            key={option.value} 
            value={option.value} 
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}

// Checkbox with proper labeling
interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'id'> {
  label: string;
  description?: string;
  error?: string;
  checkboxClassName?: string;
}

export function Checkbox({ 
  label, 
  description, 
  error,
  className = '',
  checkboxClassName = '',
  ...checkboxProps 
}: CheckboxProps) {
  const fieldId = useId();
  const descriptionId = description ? `${fieldId}-description` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`form-field ${className}`}>
      <div className="flex items-start space-x-3">
        <input
          type="checkbox"
          id={fieldId}
          className={`form-checkbox mt-1 ${checkboxClassName}`}
          aria-describedby={describedBy}
          aria-invalid={error ? 'true' : 'false'}
          {...checkboxProps}
        />
        
        <div className="flex-1">
          <label htmlFor={fieldId} className="form-label cursor-pointer">
            {label}
          </label>
          
          {description && (
            <div id={descriptionId} className="form-hint mt-1">
              {description}
            </div>
          )}
        </div>
      </div>
      
      {error && (
        <div 
          id={errorId} 
          className="form-error mt-2" 
          role="alert"
          aria-live="polite"
        >
          {error}
        </div>
      )}
    </div>
  );
}

// Radio button group
interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface RadioGroupProps {
  name: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  options: RadioOption[];
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
}

export function RadioGroup({ 
  name,
  label, 
  required = false, 
  error, 
  hint, 
  options,
  value,
  onChange,
  className = ''
}: RadioGroupProps) {
  const groupId = useId();
  const hintId = hint ? `${groupId}-hint` : undefined;
  const errorId = error ? `${groupId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <fieldset className={`form-field ${className}`} aria-describedby={describedBy}>
      <legend className={`form-label ${required ? 'required' : ''}`}>
        {label}
        {required && <span className="sr-only"> (required)</span>}
      </legend>
      
      {hint && (
        <div id={hintId} className="form-hint">
          {hint}
        </div>
      )}
      
      <div className="mt-3 space-y-3" role="radiogroup">
        {options.map((option) => {
          const optionId = `${groupId}-${option.value}`;
          const optionDescriptionId = option.description ? `${optionId}-description` : undefined;
          
          return (
            <div key={option.value} className="flex items-start space-x-3">
              <input
                type="radio"
                id={optionId}
                name={name}
                value={option.value}
                checked={value === option.value}
                disabled={option.disabled}
                onChange={(e) => onChange?.(e.target.value)}
                className="form-radio mt-1"
                aria-describedby={optionDescriptionId}
              />
              
              <div className="flex-1">
                <label htmlFor={optionId} className="form-label cursor-pointer">
                  {option.label}
                </label>
                
                {option.description && (
                  <div id={optionDescriptionId} className="form-hint mt-1">
                    {option.description}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      
      {error && (
        <div 
          id={errorId} 
          className="form-error mt-2" 
          role="alert"
          aria-live="polite"
        >
          {error}
        </div>
      )}
    </fieldset>
  );
}

// Form submission with loading states
interface FormButtonProps extends InputHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  loadingText?: string;
  children: ReactNode;
}

export function FormButton({ 
  isLoading = false, 
  loadingText = 'Submitting...', 
  children, 
  disabled,
  className = '',
  ...buttonProps 
}: FormButtonProps) {
  return (
    <button
      type="submit"
      disabled={disabled || isLoading}
      className={`btn-primary ${className}`}
      aria-describedby={isLoading ? 'submit-status' : undefined}
      {...buttonProps}
    >
      {isLoading ? loadingText : children}
      
      {isLoading && (
        <span id="submit-status" className="sr-only" aria-live="polite">
          Form is being submitted, please wait.
        </span>
      )}
    </button>
  );
}
