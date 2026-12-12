# FD001 | Explore sensor signals using training engines only.
# Use Phase 1 to prepare the training records and their RUL labels.
source("phase1_fd001.R")
invisible(capture.output(audit <- audit_fd001()))
train <- audit$train

# Exclude sensors with constant readings from the exploration.
sensors <- setdiff(paste0("sensor_", 1:21), audit$audit$train$constant)
measurements <- train[sensors]
cat("Varying sensors:", length(sensors), "\n")

# Compare two equally sized windows within each engine.
# Compare mean readings within each engine in two equal windows: RUL 80-99 and RUL 0-19.
early <- aggregate(measurements[train$rul %in% 80:99, ],
                   list(engine_id = train$engine_id[train$rul %in% 80:99]), mean)
late <- aggregate(measurements[train$rul %in% 0:19, ],
                  list(engine_id = train$engine_id[train$rul %in% 0:19]), mean)
stopifnot(identical(early$engine_id, late$engine_id), nrow(early) == 100)
# Subtract the earlier mean from the near-failure mean. Report median change and direction counts.
change <- late[sensors] - early[sensors]
print(data.frame(sensor = sensors,
                 distinct = vapply(measurements, function(x) length(unique(x)), integer(1)),
                 median_change = round(vapply(change, median, numeric(1)), 4),
                 engines_up = colSums(change > 0),
                 engines_down = colSums(change < 0)), row.names = FALSE)

# Pooled Pearson correlations describe co-movement across training rows.
# Pooled Pearson correlations describe how sensor readings move together across training rows.
correlations <- cor(measurements)
# Show sensor pairs whose absolute correlation is at least 0.85.
pairs <- which(upper.tri(correlations) & abs(correlations) >= 0.85, arr.ind = TRUE)
pair_summary <- data.frame(sensor_a = sensors[pairs[, 1]],
                           sensor_b = sensors[pairs[, 2]],
                           r = correlations[pairs])
print(pair_summary[order(-abs(pair_summary$r)), ], row.names = FALSE)
