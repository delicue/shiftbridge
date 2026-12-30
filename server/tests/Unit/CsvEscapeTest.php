<?php

use App\Services\CsvImporter;

it('escapes spreadsheet formula prefixes', function () {
    $csv = new CsvImporter;
    expect($csv->escape('=CMD()'))->toBe("'=CMD()")
        ->and($csv->escape('+1+1'))->toBe("'+1+1")
        ->and($csv->escape('@SUM(A1)'))->toBe("'@SUM(A1)");
});
