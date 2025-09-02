import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalculatorResult, FrancisTurbineInputs } from "@/types/calculator";
import { Calculator, Droplets } from "lucide-react";
import React, { useState } from "react";

const FrancisTurbineCalculator: React.FC = () => {
  const [inputs, setInputs] = useState<FrancisTurbineInputs>({
    ppg: 0,
    npg: 0,
    w1: 0,
    w2: 0,
    rpm: 0,
  });

  const [results, setResults] = useState<CalculatorResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const handleInputChange = (
    field: keyof FrancisTurbineInputs,
    value: string
  ) => {
    setInputs((prev) => ({
      ...prev,
      [field]: parseFloat(value) || 0,
    }));
  };

  const calculateFrancisTurbineResults = async () => {
    setIsCalculating(true);

    try {
      // Use actual calculation logic
      const calculationResults = calculateFrancisTurbine(inputs);
      const formattedResults = formatResults(calculationResults);

      setResults(formattedResults);
    } catch (error) {
      console.error("Calculation error:", error);
      setResults({
        Error: "Calculation failed. Please check your inputs.",
      });
    } finally {
      setIsCalculating(false);
    }
  };

  const inputFields = [
    {
      key: "H",
      label: "Head (H)",
      unit: "m",
      description: "Available head of water",
    },
    {
      key: "Q",
      label: "Flow Rate (Q)",
      unit: "m³/s",
      description: "Volume flow rate",
    },
    {
      key: "N",
      label: "Speed (N)",
      unit: "rpm",
      description: "Rotational speed",
    },
    {
      key: "D1",
      label: "Inlet Diameter (D₁)",
      unit: "m",
      description: "Runner inlet diameter",
    },
    {
      key: "D2",
      label: "Outlet Diameter (D₂)",
      unit: "m",
      description: "Runner outlet diameter",
    },
    {
      key: "B1",
      label: "Inlet Width (B₁)",
      unit: "m",
      description: "Runner inlet width",
    },
    {
      key: "B2",
      label: "Outlet Width (B₂)",
      unit: "m",
      description: "Runner outlet width",
    },
    {
      key: "beta1",
      label: "Guide Vane Angle (β₁)",
      unit: "°",
      description: "Guide vane angle",
    },
    {
      key: "beta2",
      label: "Blade Angle (β₂)",
      unit: "°",
      description: "Runner blade angle at outlet",
    },
    {
      key: "Vf1",
      label: "Flow Velocity Inlet (Vf₁)",
      unit: "m/s",
      description: "Flow velocity at inlet",
    },
    {
      key: "Vf2",
      label: "Flow Velocity Outlet (Vf₂)",
      unit: "m/s",
      description: "Flow velocity at outlet",
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center mb-4">
          <div className="p-3 bg-tokyo-blue/10 rounded-full mr-4">
            <Droplets className="h-8 w-8 text-tokyo-blue" />
          </div>
          <h2 className="text-3xl font-bold gradient-text">
            Francis Turbine Calculator
          </h2>
        </div>
        <p className="text-tokyo-comment max-w-2xl mx-auto">
          Enter the parameters for your Francis turbine to calculate power
          output, efficiency, and other performance characteristics.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calculator className="h-5 w-5 mr-2 text-tokyo-blue" />
              Input Parameters
            </CardTitle>
            <CardDescription>
              Enter the design and operating parameters for the Francis turbine
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4">
              {inputFields.map((field) => (
                <div key={field.key} className="space-y-2">
                  <Label htmlFor={field.key} className="text-sm font-medium">
                    {field.label}
                    <span className="text-tokyo-comment ml-1">
                      ({field.unit})
                    </span>
                  </Label>
                  <Input
                    id={field.key}
                    type="number"
                    step="any"
                    placeholder={`Enter ${field.label.toLowerCase()}`}
                    value={
                      inputs[field.key as keyof FrancisTurbineInputs] || ""
                    }
                    onChange={(e) =>
                      handleInputChange(
                        field.key as keyof FrancisTurbineInputs,
                        e.target.value
                      )
                    }
                    className="input-field"
                  />
                  <p className="text-xs text-tokyo-comment">
                    {field.description}
                  </p>
                </div>
              ))}
            </div>

            <Button
              onClick={calculateFrancisTurbine}
              disabled={isCalculating}
              className="w-full mt-6"
            >
              {isCalculating ? "Calculating..." : "Calculate Performance"}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        <Card>
          <CardHeader>
            <CardTitle className="text-tokyo-green">
              Calculation Results
            </CardTitle>
            <CardDescription>
              Performance characteristics and design parameters
            </CardDescription>
          </CardHeader>
          <CardContent>
            {results ? (
              <div className="space-y-4">
                {Object.entries(results).map(([key, value]) => (
                  <div
                    key={key}
                    className="flex justify-between items-center p-3 bg-tokyo-bg rounded-lg border border-tokyo-fg-gutter"
                  >
                    <span className="text-tokyo-fg font-medium">{key}</span>
                    <span className="text-tokyo-cyan font-mono text-lg">
                      {value}
                    </span>
                  </div>
                ))}

                <div className="mt-6 p-4 bg-tokyo-blue/10 rounded-lg border border-tokyo-blue/20">
                  <h4 className="font-semibold text-tokyo-blue mb-2">
                    Performance Summary
                  </h4>
                  <p className="text-sm text-tokyo-comment">
                    The Francis turbine shows good performance characteristics
                    for the given parameters. Consider optimizing the guide vane
                    angles and runner dimensions for maximum efficiency.
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <Calculator className="h-12 w-12 text-tokyo-comment mx-auto mb-4" />
                <p className="text-tokyo-comment">
                  Enter parameters and click "Calculate Performance" to see
                  results
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default FrancisTurbineCalculator;
