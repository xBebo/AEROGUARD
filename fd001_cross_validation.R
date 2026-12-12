# FD001 | Compare three models on engines held out from model fitting.
# Prepare training RUL labels. Official test engines are excluded from model selection here.
source("phase1_fd001.R")
invisible(capture.output(audit <- audit_fd001()))
train <- audit$train

# Assign whole engines to five equally sized folds.
# Fix the random seed and assign whole engines to five folds, with each engine in one fold.
set.seed(42)
engine_ids <- sample(sort(unique(train$engine_id)))
folds <- split(engine_ids, rep(seq_len(5), length.out = length(engine_ids)))

# Fix one pre-failure checkpoint per engine for all models.
# Choose one pre-failure checkpoint per engine and use it to compare all three models.
set.seed(43)
checkpoints <- do.call(rbind, lapply(split(train, train$engine_id), function(engine) {
  observed <- engine[engine$rul > 0, ]
  observed[sample.int(nrow(observed), 1), ]
}))

# Add two sensors to the age + Sensor 3 model by reducing training RSS.
# Start with cycle and Sensor 3, then add two sensors sequentially by minimizing training RSS.
fit_expanded <- function(fit_data) {
  candidates <- paste0("sensor_", 1:21)
  # Exclude sensors that are constant within the current training fold.
  candidates <- candidates[vapply(fit_data[candidates],
                                  function(x) length(unique(x)) > 1, logical(1))]
  predictors <- c("cycle", "sensor_3")
  for (step in seq_len(2)) {
    remaining <- setdiff(candidates, predictors)
    # Fit one linear regression per remaining sensor, keeping the existing predictors.
    fits <- lapply(remaining, function(sensor) {
      lm(reformulate(c(predictors, sensor), response = "rul"),
         data = fit_data, singular.ok = FALSE)
    })
    # For lm, deviance is the residual sum of squares (RSS). Keep the sensor with the lowest RSS.
    best <- which.min(vapply(fits, deviance, numeric(1)))
    predictors <- c(predictors, remaining[best])
  }
  fits[[best]]
}

# For each fold, train on the other engines and evaluate one checkpoint per held-out engine.
predictions <- do.call(rbind, lapply(seq_along(folds), function(fold) {
  validation_ids <- folds[[fold]]
  fit_data <- train[!train$engine_id %in% validation_ids, ]
  held_out <- checkpoints[checkpoints$engine_id %in% validation_ids, ]
  # Confirm that training and validation contain no shared engine IDs.
  stopifnot(!any(held_out$engine_id %in% fit_data$engine_id))

  age <- lm(rul ~ cycle, data = fit_data)
  age_sensor <- lm(rul ~ cycle + sensor_3, data = fit_data)
  expanded <- fit_expanded(fit_data)
  # Error = prediction - actual. Positive means overestimation. CV predictions are not floored at zero.
  data.frame(fold = fold, engine_id = held_out$engine_id,
             age_error = predict(age, held_out) - held_out$rul,
             age_sensor_error = predict(age_sensor, held_out) - held_out$rul,
             expanded_error = predict(expanded, held_out) - held_out$rul,
             sensors = paste(attr(terms(expanded), "term.labels")[-1], collapse = ", "))
}))

stopifnot(all(lengths(folds) == 20), anyDuplicated(predictions$engine_id) == 0L,
          setequal(predictions$engine_id, train$engine_id))

# MAE averages absolute errors. RMSE squares errors first, giving larger errors more influence.
score <- function(data) {
  c(age_mae = mean(abs(data$age_error)),
    age_sensor_mae = mean(abs(data$age_sensor_error)),
    age_rmse = sqrt(mean(data$age_error^2)),
    age_sensor_rmse = sqrt(mean(data$age_sensor_error^2)),
    expanded_mae = mean(abs(data$expanded_error)),
    expanded_rmse = sqrt(mean(data$expanded_error^2)))
}

# Print scores for each fold and all predictions pooled together, then the selected sensors.
fold_scores <- t(vapply(split(predictions, predictions$fold), score, numeric(6)))
print(round(rbind(fold_scores, pooled = score(predictions)), 2))
cat("Engines with lower absolute error after adding Sensor 3:",
    sum(abs(predictions$age_sensor_error) < abs(predictions$age_error)),
    "of", nrow(predictions), "\n")

print(unique(predictions[c("fold", "sensors")]), row.names = FALSE)
cat("Refit on all training engines:", deparse(formula(fit_expanded(train))), "\n")
