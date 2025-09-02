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
import { CalculatorResult, PeltonWheelInputs } from "@/types/calculator";
import {
  calculatePeltonWheel,
  formatResults,
} from "@/services/calculationService";
import { Calculator, Zap } from "lucide-react";
import React, { useState } from "react";

const PeltonWheelCalculator: React.FC = () => {
  const [inputs, setInputs] = useState<PeltonWheelInputs>({
    H: 0,
    Q: 0,
    N: 0,
    D: 0,
    d: 0,
    n: 0,
    Z: 0,
    Cv: 0,
    phi: 0,
    psi: 0,
  });

  const [results, setResults] = useState<CalculatorResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const handleInputChange = (field: keyof PeltonWheelInputs, value: string) => {
    setInputs((prev) => ({
      ...prev,
      [field]: parseFloat(value) || 0,
    }));
  };

  const calculatePeltonWheel = async () => {
    setIsCalculating(true);

    // Simulate calculation (replace with actual calculation logic)
    setTimeout(() => {
      const jetVelocity = inputs.Cv * Math.sqrt(2 * 9.81 * inputs.H);
      const wheelVelocity = (Math.PI * inputs.D * inputs.N) / 60;
      const power = inputs.Q * 1000 * 9.81 * inputs.H * 0.85; // Assuming 85% efficiency

      const mockResults: CalculatorResult = {
        "Power Output (kW)": (power / 1000).toFixed(2),
        "Efficiency (%)": "85.0",
        "Jet Velocity (m/s)": jetVelocity.toFixed(2),
        "Wheel Velocity (m/s)": wheelVelocity.toFixed(2),
        "Speed Ratio": (wheelVelocity / jetVelocity).toFixed(3),
        "Specific Speed": (
          (inputs.N * Math.sqrt(power / 1000)) /
          Math.pow(inputs.H, 1.25)
        ).toFixed(2),
        "Jet Power (kW)": (
          (inputs.Q * 1000 * Math.pow(jetVelocity, 2)) /
          2000
        ).toFixed(2),
      };

      setResults(mockResults);
      setIsCalculating(false);
    }, 1000);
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
      description: "Total volume flow rate",
    },
    {
      key: "N",
      label: "Speed (N)",
      unit: "rpm",
      description: "Rotational speed of wheel",
    },
    {
      key: "D",
      label: "Pitch Circle Diameter (D)",
      unit: "m",
      description: "Diameter of pitch circle",
    },
    {
      key: "d",
      label: "Jet Diameter (d)",
      unit: "m",
      description: "Diameter of water jet",
    },
    {
      key: "n",
      label: "Number of Jets (n)",
      unit: "-",
      description: "Number of jets hitting the wheel",
    },
    {
      key: "Z",
      label: "Number of Buckets (Z)",
      unit: "-",
      description: "Number of buckets on the wheel",
    },
    {
      key: "Cv",
      label: "Velocity Coefficient (Cv)",
      unit: "-",
      description: "Nozzle velocity coefficient (0.95-0.99)",
    },
    {
      key: "phi",
      label: "Speed Ratio (φ)",
      unit: "-",
      description: "Ratio of wheel speed to jet speed",
    },
    {
      key: "psi",
      label: "Jet Ratio (ψ)",
      unit: "-",
      description: "Ratio of jet diameter to wheel diameter",
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center mb-4">
          <div className="p-3 bg-tokyo-cyan/10 rounded-full mr-4">
            <Zap className="h-8 w-8 text-tokyo-cyan" />
          </div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-tokyo-cyan to-tokyo-blue bg-clip-text text-transparent">
            Pelton Wheel Calculator
          </h2>
        </div>
        <p className="text-tokyo-comment max-w-2xl mx-auto">
          Enter the parameters for your Pelton wheel turbine to calculate power
          output, efficiency, and jet characteristics for high head
          applications.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calculator className="h-5 w-5 mr-2 text-tokyo-cyan" />
              Input Parameters
            </CardTitle>
            <CardDescription>
              Enter the design and operating parameters for the Pelton wheel
              turbine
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
                    value={inputs[field.key as keyof PeltonWheelInputs] || ""}
                    onChange={(e) =>
                      handleInputChange(
                        field.key as keyof PeltonWheelInputs,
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
              onClick={calculatePeltonWheel}
              disabled={isCalculating}
              className="w-full mt-6 bg-tokyo-cyan hover:bg-tokyo-blue1"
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
              Performance characteristics and jet analysis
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

                <div className="mt-6 p-4 bg-tokyo-cyan/10 rounded-lg border border-tokyo-cyan/20">
                  <h4 className="font-semibold text-tokyo-cyan mb-2">
                    Performance Summary
                  </h4>
                  <p className="text-sm text-tokyo-comment">
                    The Pelton wheel shows optimal performance for high head
                    applications. Consider adjusting the number of jets and
                    bucket design for maximum efficiency.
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

export default PeltonWheelCalculator;
