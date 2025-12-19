ALTER TABLE `modelMetadata` MODIFY COLUMN `version` varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE `predictions` MODIFY COLUMN `userId` int NOT NULL;--> statement-breakpoint
ALTER TABLE `modelMetadata` ADD `trainingDataSize` int NOT NULL;--> statement-breakpoint
ALTER TABLE `predictions` ADD `xgbPrediction` enum('Basic','Standard','Premium') NOT NULL;--> statement-breakpoint
ALTER TABLE `predictions` ADD `xgbConfidence` float NOT NULL;--> statement-breakpoint
ALTER TABLE `modelMetadata` DROP COLUMN `featureImportance`;