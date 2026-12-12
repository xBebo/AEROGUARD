# FD001 | Inference for the selected OLS formula, using training engines.
# Fit the selected expanded formula on training data. Inference is exploratory after selection.
source("phase1_fd001.R")
invisible(capture.output(audit <- audit_fd001()))
train <- audit$train
model <- lm(rul ~ cycle + sensor_3 + sensor_11 + sensor_4,
            data = train, na.action = na.fail)

# Cluster sandwich covariance with the CR1 finite-sample correction.
# Estimate CR1 cluster-robust coefficient covariance to allow dependence within each engine.
design <- model.matrix(model)
# Sum row contributions within each engine before calculating coefficient uncertainty.
engine_scores <- rowsum(design * residuals(model), train$engine_id)
engines <- nrow(engine_scores)
observations <- nrow(design)
parameters <- ncol(design)
bread <- solve(crossprod(design))
# Apply the finite-sample correction and combine matrices to estimate coefficient covariance.
correction <- engines / (engines - 1) * (observations - 1) / (observations - parameters)
covariance <- correction * bread %*% crossprod(engine_scores) %*% bread
stopifnot(all(diag(covariance) > 0), isSymmetric(unname(covariance), tol = 1e-8))

# Compute coefficient standard errors, 95% confidence intervals, and p-values.
df <- engines - 1
estimate <- coef(model)
se <- sqrt(diag(covariance))
margin <- qt(0.975, df) * se
coefficients <- cbind(estimate, se, lower_95 = estimate - margin,
                      upper_95 = estimate + margin,
                      p = 2 * pt(-abs(estimate / se), df))
print(coefficients, digits = 5)

# Joint Wald test: all three sensor coefficients are zero, given cycle.
# Joint Wald test: are all three sensor coefficients zero after accounting for cycle?
sensor_terms <- c("sensor_3", "sensor_11", "sensor_4")
sensor_estimates <- estimate[sensor_terms]
q <- length(sensor_terms)
wald_f <- drop(crossprod(sensor_estimates,
                        solve(covariance[sensor_terms, sensor_terms], sensor_estimates))) / q
cat("\nJoint sensor test\n")
print(c(F = wald_f, df1 = q, df2 = df, p = pf(wald_f, q, df, lower.tail = FALSE)))
