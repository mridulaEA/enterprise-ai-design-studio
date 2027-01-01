# Prices and limits

| File | Holds | Read |
| --- | --- | --- |
| `data/prices/aws.json` | 65 prices, from the public AWS price files | 1 January 2027 |
| `data/prices/azure.json` | 67 prices, from the Azure retail price service, one-month and one-year reservations included | 1 January 2027 |
| `data/prices/gcp.json` | Google Cloud prices, copied by hand from the pricing pages | 1 January 2027 |
| `data/prices/models.json` | Model prices, allowances, regional prices and the size of a reserved unit, copied by hand | 1 January 2027 |

All are list prices before any discount, for US East and Central Europe. Where a vendor lists no European price, the American one is used and the page says so.

## Bring them up to date

```sh
npm run prices:refresh           # AWS and Azure, no account needed
npm run prices:refresh -- aws    # one of them
npm run validate                 # says when a file is more than 90 days old
```

The script matches each price by its exact usage type. If a vendor renames one, it says which price was not found and keeps the old figure. When a vendor asks it to slow down, it waits and tries again. Google Cloud and the model vendors publish no open price file, so open the pages named in those two files and change them by hand, with the new date in `readOn`.

## How a price becomes a bill

`src/catalog/products.ts` gives each product a formula, such as `calls*in/1e6`, and the price it uses. The words are listed at the top of that file. The *Cost* tab shows the formula with the real numbers in it.

## Limits

A limit has a starting value, the steps it can be raised to, and a source. Model allowances follow the vendors' published tiers. Where a vendor publishes no fixed figure, the value is a planning assumption, and every table says *Our assumption*.

## Sign-in

Almost every company has a sign-in already, so by default a scenario uses it and pays nothing. A new customer sign-in is paid by the person and can be the largest line on the bill. Choose one on the map to see it.
