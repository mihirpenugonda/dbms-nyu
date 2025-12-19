CREATE TABLE `modelMetadata` (
	`id` int AUTO_INCREMENT NOT NULL,
	`modelName` varchar(100) NOT NULL,
	`modelType` varchar(50) NOT NULL,
	`accuracy` float NOT NULL,
	`version` varchar(50) NOT NULL,
	`trainingDate` timestamp NOT NULL,
	`featureImportance` json,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `modelMetadata_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `predictions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`highBP` int NOT NULL,
	`highChol` int NOT NULL,
	`bmi` float NOT NULL,
	`smoker` int NOT NULL,
	`stroke` int NOT NULL,
	`heartDiseaseOrAttack` int NOT NULL,
	`physActivity` int NOT NULL,
	`fruits` int NOT NULL,
	`veggies` int NOT NULL,
	`hvyAlcoholConsump` int NOT NULL,
	`genHlth` int NOT NULL,
	`mentHlth` int NOT NULL,
	`physHlth` int NOT NULL,
	`diffWalk` int NOT NULL,
	`sex` int NOT NULL,
	`age` int NOT NULL,
	`education` int NOT NULL,
	`income` int NOT NULL,
	`lrPrediction` enum('Basic','Standard','Premium') NOT NULL,
	`lrConfidence` float NOT NULL,
	`rfPrediction` enum('Basic','Standard','Premium') NOT NULL,
	`rfConfidence` float NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `predictions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `predictions` ADD CONSTRAINT `predictions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;