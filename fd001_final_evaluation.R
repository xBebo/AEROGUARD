# FD001 | Frozen models scored once per engine at the official test endpoint.
# Prepare the data and fit the three fixed model formulas on all training records using lm.
invisible(capture.output(audit <- source("phase1_fd001.R")))
invisible(capture.output(data <- audit_fd001()))
train <- data$train
models <- list(age = lm(rul ~ cycle, data = train),
               age_sensor_3 = lm(rul ~ cycle + sensor_3, data = train),
               expanded = lm(rul ~ cycle + sensor_3 + sensor_11 + sensor_4,
                             data = train))

# Match each official endpoint to the predictor row at its last observed cycle.
# Match official labels to the last predictor row: one prediction for each of the 100 test engines.
endpoints <- merge(data$endpoints, subset(data$test, select = -rul),
                   by = c("engine_id", "cycle"))
stopifnot(nrow(endpoints) == 100L, anyDuplicated(endpoints$engine_id) == 0L)
actual <- endpoints$rul
# MAE measures error magnitude, RMSE emphasizes large errors, and positive bias means overestimation.
score <- function(error) {
  c(MAE = mean(abs(error)), RMSE = sqrt(mean(error^2)), bias = mean(error))
}
# Apply the models learned from training to the test endpoint predictors.
raw <- vapply(models, predict, numeric(nrow(endpoints)), newdata = endpoints)

# Physical lower bound fixed before scoring. Apply it to all three models.
# Floor all three models at zero and report both raw and floored scores for comparison.
bounded <- pmax(raw, 0)
cat("Official endpoint scores in cycles\n")
print(round(t(apply(bounded - actual, 2, score)), 2))
cat("\nRaw endpoint scores in cycles\n")
print(round(t(apply(raw - actual, 2, score)), 2))
cat("\nRaw predictions below zero\n")
print(colSums(raw < 0))

# Evaluate engines with actual RUL <= 50 separately. This subgroup is defined using the test answers.
near_failure <- actual <= 50
cat("\nExpanded model, actual RUL <= 50 cycles (n =", sum(near_failure), ")\n")
print(round(score(bounded[near_failure, "expanded"] - actual[near_failure]), 2))
