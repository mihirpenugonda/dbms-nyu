CREATE TABLE `insurancePlans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`planName` enum('Basic','Standard','Premium') NOT NULL,
	`monthlyPremium` float NOT NULL,
	`annualPremium` float NOT NULL,
	`deductible` float NOT NULL,
	`coverageLimit` float NOT NULL,
	`description` text NOT NULL,
	`features` text NOT NULL,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `insurancePlans_id` PRIMARY KEY(`id`),
	CONSTRAINT `insurancePlans_planName_unique` UNIQUE(`planName`)
);
--> statement-breakpoint
CREATE TABLE `planAdjustments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`planId` int NOT NULL,
	`adjustedBy` int NOT NULL,
	`previousPremium` float NOT NULL,
	`newPremium` float NOT NULL,
	`adjustmentReason` text NOT NULL,
	`externalDataSource` varchar(255),
	`adjustmentPercentage` float NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `planAdjustments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `retrainingJobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`modelType` varchar(50) NOT NULL,
	`triggeredBy` int NOT NULL,
	`status` enum('pending','running','completed','failed') NOT NULL DEFAULT 'pending',
	`dataSource` varchar(255) NOT NULL,
	`dataSize` int NOT NULL,
	`oldAccuracy` float,
	`newAccuracy` float,
	`errorMessage` text,
	`startedAt` timestamp,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `retrainingJobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `planAdjustments` ADD CONSTRAINT `planAdjustments_planId_insurancePlans_id_fk` FOREIGN KEY (`planId`) REFERENCES `insurancePlans`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `planAdjustments` ADD CONSTRAINT `planAdjustments_adjustedBy_users_id_fk` FOREIGN KEY (`adjustedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `retrainingJobs` ADD CONSTRAINT `retrainingJobs_triggeredBy_users_id_fk` FOREIGN KEY (`triggeredBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;