<?php

namespace App\Domain\Repository;

use App\Domain\Model\CollectedItem;

interface CollectedItemRepository
{
    public function save(CollectedItem $item): void;
    public function findAll(): array;
    public function deleteAll(): void;
    public function deleteItem(string $code): void;
    public function existsByCode(string $code): bool;
}
