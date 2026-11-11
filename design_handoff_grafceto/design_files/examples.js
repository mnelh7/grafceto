/* Built-in Grafceto examples. window.GRAFCETO_EXAMPLES */
window.GRAFCETO_EXAMPLES = [
  {
    id: 'dryer',
    name: 'Electric Hand Dryer',
    blurb: 'When the sensor detects hands, the blower runs for 15 seconds, then stops.',
    code: `grafcet "Electric Hand Dryer" {
  initial step S0 "Idle" {
    action "Wait for hands"
  }

  transition T1 from S0 to S1 when "B1 = 1"

  step S1 "Drying" {
    action "M1 := ON"
    action "Timer T15 start"
  }

  transition T2 from S1 to S2 when "T15 done"

  step S2 "Stop Blower" {
    action "M1 := OFF"
  }

  transition T3 from S2 to S0 when "1"
}`,
  },
  {
    id: 'conveyor',
    name: 'Conveyor',
    blurb: 'A guarded motor that starts on demand and stops on command or if the guard opens.',
    code: `grafcet "Conveyor" {
  initial S0: "Stopped" / "M1 := OFF"
  T1: S0 -> S1 when "Start AND GuardClosed"
  S1: "Running" / "M1 := ON"
  T2: S1 -> S0 when "Stop OR NOT GuardClosed"
}`,
  },
  {
    id: 'twohand',
    name: 'Two Hand Control',
    blurb: 'Two channels must activate in parallel before the cycle is enabled — a safety pattern.',
    code: `grafcet "Two Hand Control" {
  initial S0: "Ready"

  T1: S0 -> [S1, S2] when "Start"

  S1: "Left channel active" / "K1 := ON"
  S2: "Right channel active" / "K2 := ON"

  T2: [S1, S2] -> S3 when "Both channels OK"

  S3: "Cycle enabled" / "Enable := TRUE"
  T3: S3 -> S0 when "Reset"
}`,
  },
];
