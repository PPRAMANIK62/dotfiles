import React from 'react';
import { Check } from 'lucide-react';

interface Step {
  id: string;
  title: string;
  description?: string;
}

interface StepperProps {
  steps: Step[];
  currentStep: number;
  completedSteps?: number[];
  orientation?: 'horizontal' | 'vertical';
  onStepClick?: (stepIndex: number) => void;
}

export const Stepper: React.FC<StepperProps> = ({
  steps,
  currentStep,
  completedSteps = [],
  orientation = 'horizontal',
  onStepClick,
}) => {
  const isHorizontal = orientation === 'horizontal';

  return (
    <div className={`flex ${isHorizontal ? 'items-center' : 'flex-col'} gap-4`}>
      {steps.map((step, index) => {
        const isCompleted = completedSteps.includes(index);
        const isCurrent = index === currentStep;
        const isClickable = onStepClick && (isCompleted || index <= currentStep);

        return (
          <div
            key={step.id}
            className={`flex ${isHorizontal ? 'items-center' : 'items-start'} gap-3`}
          >
            {/* Step indicator */}
            <div
              className={`
                flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
                transition-all duration-150 cursor-pointer
                ${isCompleted
                  ? 'bg-green-500 text-white'
                  : isCurrent
                  ? 'bg-blue-500 text-white'
                  : 'bg-neutral-200 text-neutral-500'
                }
                ${isClickable ? 'hover:scale-105' : 'cursor-default'}
              `}
              onClick={() => isClickable && onStepClick?.(index)}
            >
              {isCompleted ? <Check size={16} /> : index + 1}
            </div>

            {/* Step content */}
            <div className={`${isHorizontal ? 'text-center' : 'text-left'}`}>
              <div
                className={`text-sm font-medium ${
                  isCurrent ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-neutral-500'
                }`}
              >
                {step.title}
              </div>
              {step.description && (
                <div className="text-xs text-neutral-400 mt-1">
                  {step.description}
                </div>
              )}
            </div>

            {/* Connector line */}
            {index < steps.length - 1 && (
              <div
                className={`
                  ${isHorizontal ? 'w-12 h-0.5' : 'w-0.5 h-12 ml-4'}
                  ${isCompleted ? 'bg-green-500' : 'bg-neutral-200'}
                  transition-colors duration-150
                `}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};
