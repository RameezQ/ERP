"use client";
import React, { useEffect, useState } from "react";
import SecButton from "./SecButton";
import PrimaryButton from "./PrimaryButton";
import { ArrowLeft, ArrowRight, Check, Send, ChevronRight } from "lucide-react";
import ConfettiExplosion from "react-confetti-explosion";

const Stepper = ({
  steps,
  initialStep = 1,
  onStepChange,
  onComplete,
  currentStep: externalCurrentStep,
  className = "max-w-6xl mx-auto mt-5",
}) => {
  const [currentStep, setCurrentStep] = useState(initialStep - 1);
  const [loading, setLoading] = useState(false);
  const [isExploding, setIsExploding] = useState(false);

  const goToNextStep = () => {
    if (currentStep < steps.length - 1) {
      const newStep = currentStep + 1;
      setCurrentStep(newStep);
      onStepChange?.(newStep);
    } else {
      onComplete?.();
    }
  };

  const currentStepData = steps[currentStep];

  useEffect(() => {
    if (externalCurrentStep !== undefined) {
      setCurrentStep(externalCurrentStep - 1);
    }
  }, [externalCurrentStep]);

  const goToPreviousStep = async () => {
    if (currentStep > 0) {
      if (currentStepData?.onMoveBack) {
        await currentStepData.onMoveBack();
      }
      const newStep = currentStep - 1;
      setCurrentStep(newStep);
      onStepChange?.(newStep);
    }
  };

  const handleNext = async () => {
    if (currentStepData?.onMoveNext) {
      setLoading(true);
      try {
        const result = await currentStepData.onMoveNext();
        if (result !== false) {
          goToNextStep();
        }
      } catch (error) {
        console.error("Error during onMoveNext:", error);
      } finally {
        setLoading(false);
      }
    } else {
      goToNextStep();
    }
  };

  return (
    <div className={className}>
      {/* Enhanced Professional Stepper Header */}
      <div className="relative mb-6">
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-6 shadow-md">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <React.Fragment key={index}>
                <div className="flex flex-col items-center flex-shrink-0 relative">
                  <StepIndicator
                    stepNumber={index + 1}
                    currentStep={currentStep}
                    isCompleted={index < currentStep}
                    isCurrent={index === currentStep}
                  />
                  <span
                    className={`text-sm font-semibold mt-3 text-center transition-all duration-300 ${
                      currentStep === index
                        ? "text-blue-700"
                        : index < currentStep
                        ? "text-green-700"
                        : "text-gray-500"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>

                {index < steps.length - 1 && (
                  <div className="flex-1 flex items-center mx-4 relative">
                    <div className="w-full h-1 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-700 ease-out rounded-full ${
                          index < currentStep
                            ? "w-full bg-gradient-to-r from-green-500 to-green-600"
                            : "w-0 bg-gradient-to-r from-blue-500 to-blue-600"
                        }`}
                      />
                    </div>
                    {index < currentStep && (
                      <ChevronRight className="absolute right-0 w-4 h-4 text-green-600" />
                    )}
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-lg">
        <div className="p-8 min-h-[300px]">
          {currentStepData?.content(goToNextStep, goToPreviousStep)}
        </div>
      </div>

      {/* Navigation */}
      {!currentStepData?.hideNavigation && (
        <div className="flex justify-between items-center mt-6 px-2">
          {!currentStepData?.hideBackButton && currentStep > 0 ? (
            <SecButton
              onClick={goToPreviousStep}
              className="group flex items-center gap-2 px-6 py-3 bg-white border-2 border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-md transition-all duration-200 font-medium"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform duration-200" />
              Back
            </SecButton>
          ) : (
            <div></div>
          )}

          <div className="flex items-center gap-4">
            {/* Step Counter */}
            <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-100 px-4 py-2 rounded-lg">
              <span className="font-semibold text-gray-700">
                {currentStep + 1}
              </span>
              <span>of</span>
              <span className="font-semibold text-gray-700">
                {steps.length}
              </span>
            </div>

            {!currentStepData?.hideNextButton && (
              <PrimaryButton
                onClick={handleNext}
                className="group flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-200 font-semibold"
                disabled={currentStepData?.isLoading}
                isLoading={currentStepData?.isLoading}
              >
                {currentStep < steps.length - 1
                  ? currentStepData?.nextButtonText || "Next Step"
                  : "Complete"}
                {currentStep < steps.length - 1 ? (
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
                ) : (
                  <Send className="w-4 h-4 group-hover:scale-110 transition-transform duration-200" />
                )}
                {isExploding && (
                  <ConfettiExplosion
                    particleCount={30}
                    duration={3500}
                    force={0.4}
                  />
                )}
              </PrimaryButton>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const StepIndicator = ({ stepNumber, isCompleted, isCurrent }) => {
  return (
    <div className="relative">
      {/* Active step ring */}
      {isCurrent && (
        <div className="absolute inset-0 w-12 h-12 rounded-full bg-blue-500 animate-ping opacity-20 -m-0.5"></div>
      )}

      {/* Main indicator */}
      <div
        className={`relative w-11 h-11 flex items-center justify-center rounded-full font-bold transition-all duration-400 ${
          isCompleted
            ? "bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg scale-105"
            : isCurrent
            ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg scale-110 ring-4 ring-blue-200"
            : "bg-white border-2 border-gray-300 text-gray-500 hover:border-gray-400"
        }`}
      >
        {isCompleted ? (
          <Check className="w-6 h-6" />
        ) : (
          <span className="text-sm font-bold">{stepNumber}</span>
        )}
      </div>
    </div>
  );
};

export default Stepper;
