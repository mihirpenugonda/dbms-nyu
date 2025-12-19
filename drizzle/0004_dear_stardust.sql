CREATE TABLE `planSelections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`predictionId` int NOT NULL,
	`planId` int NOT NULL,
	`selectedPlan` enum('Basic','Standard','Premium') NOT NULL,
	`recommendedPlan` enum('Basic','Standard','Premium') NOT NULL,
	`monthlyPremium` float NOT NULL,
	`status` enum('pending','active','cancelled') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `planSelections_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `planSelections` ADD CONSTRAINT `planSelections_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `planSelections` ADD CONSTRAINT `planSelections_predictionId_predictions_id_fk` FOREIGN KEY (`predictionId`) REFERENCES `predictions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `planSelections` ADD CONSTRAINT `planSelections_planId_insurancePlans_id_fk` FOREIGN KEY (`planId`) REFERENCES `insurancePlans`(`id`) ON DELETE no action ON UPDATE no action;