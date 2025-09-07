import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Dimensions,
} from "react-native";

type Step = "doctor" | "datetime" | "confirm";

type Props = {
  currentStep: Step;
  onStepPress: (step: Step) => void;
  completedSteps: Step[];
  selectedDoctor: any;
  selectedDate: string;
  selectedTime: string;
};

const stepConfig = {
  doctor: { title: "Doctor", subtitle: "Choose", icon: "👨‍⚕️", order: 1 },
  datetime: { title: "Date & Time", subtitle: "Pick", icon: "📅", order: 2 },
  confirm: { title: "Confirm", subtitle: "Finish", icon: "✅", order: 3 },
};

export default function MultiStepStepper({
  currentStep,
  onStepPress,
  completedSteps,
  selectedDoctor,
  selectedDate,
  selectedTime,
}: Props) {
  const { width } = Dimensions.get("window");
  const isDesktop = Platform.OS === "web" && width > 600;

  const steps = Object.keys(stepConfig) as Step[];
  const currentOrder = stepConfig[currentStep].order;

  const getStatus = (step: Step) => {
    if (completedSteps.includes(step)) return "completed";
    if (step === currentStep) return "current";
    return stepConfig[step].order < currentOrder ? "completed" : "pending";
  };

  const getSummary = (step: Step) => {
    switch (step) {
      case "doctor":
        return selectedDoctor?.name || "";
      case "datetime":
        return (selectedDate && selectedTime)
          ? `${new Date(selectedDate).toLocaleDateString()} ${selectedTime}`
          : "";
      case "confirm":
        return "Ready to book";
      default:
        return "";
    }
  };

  return (
    <View style={[styles.container, isDesktop && styles.desktopContainer]}>
      <View style={[styles.stepper, isDesktop && styles.desktopStepper]}>
        {steps.map((step, i) => {
          const status = getStatus(step);
          const { title, subtitle, icon } = stepConfig[step];
          const summary = getSummary(step);
          const isLast = i === steps.length - 1;

          return (
            <View key={step} style={styles.stepWrapper}>
              <TouchableOpacity
                style={[
                  styles.step,
                  status === "completed" && styles.completed,
                  status === "current" && styles.current,
                  status === "pending" && styles.pending,
                ]}
                onPress={() => onStepPress(step)}
                disabled={status === "pending" && stepConfig[step].order > currentOrder}
              >
                <View style={styles.circle}>
                  <Text style={styles.icon}>
                    {status === "completed" ? "✓" : icon}
                  </Text>
                </View>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.subtitle}>{summary || subtitle}</Text>
              </TouchableOpacity>

              {!isLast && <View style={styles.connector} />}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const colors = {
  primary: "#3498db",
  success: "#27ae60",
  gray: "#bdc3c7",
  text: "#333",
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    paddingVertical: 8, // was 16
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  stepper: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stepWrapper: {
    flex: 1,
    alignItems: "center",
    position: "relative",
  },
  step: {
    alignItems: "center",
    padding: 4, // was 8
  },
  circle: {
    width: 22, // was 32
    height: 22, // was 32
    borderRadius: 11, // was 16
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 2, // was 4
    backgroundColor: colors.gray,
  },
  icon: { color: "#fff", fontSize: 12 }, // was 16
  title: { fontSize: 10, fontWeight: "600", color: colors.text }, // was 12
  subtitle: { fontSize: 8, color: "#666" }, // was 10
  connector: {
    position: "absolute",
    top: 11, // was 16 (center of new circle)
    left: "50%",
    width: "100%",
    height: 1, // was 2
    backgroundColor: "#eee",
    zIndex: -1,
  },
  // States
  completed: { opacity: 1 },
  current: { opacity: 1 },
  pending: { opacity: 0.5 },
  // Desktop tweaks
  desktopContainer: { paddingVertical: 10 }, // was 20
  desktopStepper: { maxWidth: 500, alignSelf: "center" }, // was 700
});
