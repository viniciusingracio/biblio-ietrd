-- CreateTable
CREATE TABLE `Subject` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(120) NOT NULL,
    `rangeStart` INTEGER NULL,
    `rangeEnd` INTEGER NULL,
    `location` VARCHAR(200) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Subject_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Title` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `number` INTEGER NOT NULL,
    `title` VARCHAR(300) NOT NULL,
    `author` VARCHAR(200) NULL,
    `subjectId` INTEGER NULL,
    `isbn` VARCHAR(20) NULL,
    `location` VARCHAR(200) NULL,
    `coverUrl` VARCHAR(500) NULL,
    `synopsis` TEXT NULL,
    `searchText` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Title_number_key`(`number`),
    INDEX `Title_subjectId_idx`(`subjectId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Copy` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(20) NOT NULL,
    `suffix` INTEGER NOT NULL,
    `titleId` INTEGER NOT NULL,
    `status` ENUM('AVAILABLE', 'LOANED', 'RESERVED', 'REPAIR', 'LOST') NOT NULL DEFAULT 'AVAILABLE',
    `note` VARCHAR(300) NULL,
    `labelPrintedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Copy_code_key`(`code`),
    INDEX `Copy_status_idx`(`status`),
    UNIQUE INDEX `Copy_titleId_suffix_key`(`titleId`, `suffix`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Reader` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `cardNumber` INTEGER NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(30) NULL,
    `note` TEXT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `searchText` TEXT NOT NULL,
    `cardPrintedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Reader_cardNumber_key`(`cardNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Loan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `copyId` INTEGER NOT NULL,
    `readerId` INTEGER NOT NULL,
    `loanedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `dueDate` DATE NOT NULL,
    `returnedAt` DATETIME(3) NULL,
    `renewals` INTEGER NOT NULL DEFAULT 0,
    `createdBy` VARCHAR(60) NULL,
    `returnedBy` VARCHAR(60) NULL,
    `lastRemindedAt` DATETIME(3) NULL,

    INDEX `Loan_returnedAt_dueDate_idx`(`returnedAt`, `dueDate`),
    INDEX `Loan_copyId_returnedAt_idx`(`copyId`, `returnedAt`),
    INDEX `Loan_readerId_returnedAt_idx`(`readerId`, `returnedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Reservation` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `titleId` INTEGER NOT NULL,
    `readerId` INTEGER NOT NULL,
    `status` ENUM('WAITING', 'READY', 'FULFILLED', 'CANCELLED') NOT NULL DEFAULT 'WAITING',
    `copyId` INTEGER NULL,
    `createdBy` VARCHAR(60) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `readyAt` DATETIME(3) NULL,
    `closedAt` DATETIME(3) NULL,

    INDEX `Reservation_titleId_status_idx`(`titleId`, `status`),
    INDEX `Reservation_readerId_status_idx`(`readerId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Setting` (
    `key` VARCHAR(60) NOT NULL,
    `value` TEXT NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Title` ADD CONSTRAINT `Title_subjectId_fkey` FOREIGN KEY (`subjectId`) REFERENCES `Subject`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Copy` ADD CONSTRAINT `Copy_titleId_fkey` FOREIGN KEY (`titleId`) REFERENCES `Title`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Loan` ADD CONSTRAINT `Loan_copyId_fkey` FOREIGN KEY (`copyId`) REFERENCES `Copy`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Loan` ADD CONSTRAINT `Loan_readerId_fkey` FOREIGN KEY (`readerId`) REFERENCES `Reader`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reservation` ADD CONSTRAINT `Reservation_titleId_fkey` FOREIGN KEY (`titleId`) REFERENCES `Title`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reservation` ADD CONSTRAINT `Reservation_readerId_fkey` FOREIGN KEY (`readerId`) REFERENCES `Reader`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Reservation` ADD CONSTRAINT `Reservation_copyId_fkey` FOREIGN KEY (`copyId`) REFERENCES `Copy`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
