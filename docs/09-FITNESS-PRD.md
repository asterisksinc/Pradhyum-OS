# Fitness and nutrition

## Job

Run, train, eat and take supplements on the days planned, and see the body change monthly.

## Behaviour

- Plan: Mon push, Tue cardio, Wed pull, Thu cardio, Fri legs, Sat cardio, with a run each day. Sunday rests.
- Muscles trained light up the dot figure until the next session.
- Month end asks for weight, waist and a photo, side by side with last month.
- Four supplements with times: biotin, multivitamin, fish oil, magnesium.
- Water target is 4 litres a day, sipped across the day. An optional extra for training days can be set.

## Limits

No diet targets below normal needs, no supplement doses, no medical advice. Photos stay in private storage.

## Data

<!-- data: workouts, body_metrics -->
**workouts** (Workout)

| Field | Kind | Required |
| --- | --- | --- |
| date | day (India time) | yes |
| type | choice: Run, Push, Pull, Legs, Cardio, MMA, Strength, Arms, Abs and core, Conditioning, Mobility, Walk, Recovery |  |
| distance_km | number |  |
| minutes | whole number | yes |
| intensity | whole number |  |
| muscles | list |  |
| recovery | whole number |  |
| notes | long text |  |

**body_metrics** (Body check)

| Field | Kind | Required |
| --- | --- | --- |
| date | day (India time) | yes |
| weight_kg | number | yes |
| height_cm | number |  |
| waist_cm | number |  |
| photo | file |  |
| notes | text |  |
<!-- /data -->
