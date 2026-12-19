// ID: 1ffca02c22a55e164350b80c28aa2d77
/**
 *
 * GMC Disapproval Checker
 *
 * This script checks your Google Merchant Centre for disapproved products. It will send you emails if the percentage of
 * disapproved products exceeds a specified threshold. You need to select the Merchant API (Products) in the Advanced Apis
 * section to run this script, and your Google Cloud project must be registered with your Merchant Center account
 * (see https://developers.google.com/merchant/api/guides/quickstart/registration). The Shopping Content API this
 * script used before was sunset by Google on 18 August 2026.
 *
 * Google AdWords Script maintained on brainlabsdigital.com
 *
 */


// ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~//
// ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~//
// Options

var merchantId = 1234567;
// Replace this with your Merchant Center ID.

var threshold = 30;
// Percentage of disapproved products you would like to be alerted by.
// Do NOT include the percentage sign in this variable.

var email = ['aa@example.com'];
// Email addresses to send the disapproval alert to.
// If there is more than one email they should be comma separated
// - e.g. ["aa@example.com", "bb@example.com"]

// ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~//
// ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~//
// Filters
// These two variables store the product ID's that we want to filter by.
// The ID's need to be in string format e.g. productIdToInclude = ["123"];
// These are actually substrings of the product's offerId (the ID you give the product in your feed),
// so be careful not to use strings which are not reasonably specific.

var productIdToInclude = [];
var productIdToExclude = [];

// ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~//
// ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~//
// Functions

function main() {

  var pageToken;
  var pageSize = 250;
  // These variables are used to fetch all the products (maximum of 1000) on a page
  // in the merchant centre. We can then iterate over the pages by using the next
  // page token which is given as part of the response to our request.

  var totalProducts = 0;
  var numberDisapprovedProducts = 0;

  do {
    // This is a quick check to see if the filters supplied are valid
    checkFiltersDontContradict(productIdToInclude, productIdToExclude);

    // In the Merchant API the status of a product is part of the product itself (productStatus).
    var response = MerchantApiProducts.Accounts.Products.list('accounts/' + merchantId, {
      pageToken: pageToken,
      pageSize: pageSize
    });

    if (response.products) {
      for (var i = 0; i < response.products.length; i++) {
        product = response.products[i];
        if (satisfiesAllFilters(product)) {
          totalProducts += 1;
          if (isDisapproved(product)) {
            numberDisapprovedProducts++;
          }
        }
      }
    } else {
      Logger.log('No more products in account ' + merchantId);
    }
    // We then pull our next PageToken from our response and use it to make a new request.
    // If there is no next PageToken then we exit our iteration.
    pageToken = response.nextPageToken;
  } while (pageToken);

  disapprovalPercentage = (numberDisapprovedProducts * 100) / totalProducts;
  Logger.log(numberDisapprovedProducts + ' of ' + totalProducts
    + ' products in your account were disapproved - '
    + disapprovalPercentage.toFixed(2) + '%')

  // If our threshold is exceeded then we assemble an email with details of the alert and send it to our contact emails.
  if (disapprovalPercentage >= threshold) {

    var subject = merchantId + ' GMC Disapproval Alert Email';
    var message = numberDisapprovedProducts + ' of ' + totalProducts
      + ' products in your GMC (' + merchantId + ') were disapproved - '
      + disapprovalPercentage.toFixed(2) + '%' + '\n';

    MailApp.sendEmail(email.join(','), subject, message);
    Logger.log('Message to ' + email.join(',') + ' sent.');
  }
}

// A product counts as disapproved when its first destination status lists disapproved countries
// and no approved countries (the Merchant API has no single 'status' string per destination).
function isDisapproved(product) {
  var statuses = product['productStatus'] && product['productStatus']['destinationStatuses'];
  if (!statuses || !statuses.length) {
    return false;
  }
  var first = statuses[0];
  var disapproved = first['disapprovedCountries'] || [];
  var approved = first['approvedCountries'] || [];
  return disapproved.length > 0 && approved.length === 0;
}

function checkFiltersDontContradict(productIdToInclude, productIdToExclude) {
  if (productIdToInclude.length && productIdToExclude.length) {
    for (var i in productIdToInclude) {
      if (productIdToExclude.indexOf(productIdToInclude[i]) > -1) {
        throw "Filters have shared values - can not include and exclude simultaneously";
      }
    }
  } else {
    return true;
  }
}

function satisfiesAllFilters(product) {
  return (satisfiesIdIncludeFilters(productIdToInclude, product)
    && satisfiesIdExcludeFilters(productIdToExclude, product));
}

function satisfiesIdIncludeFilters(productIdToInclude, product) {
  if (productIdToInclude.length) {
    for (index = 0; index < productIdToInclude.length; ++index) {
      if (product['offerId'].indexOf(productIdToInclude[index]) !== -1) {
        return true;
      }
    }
    return false;
  }
  else {
    return true;
  }
}

function satisfiesIdExcludeFilters(productIdToExclude, product) {
  if (productIdToExclude.length) {
    for (var index = 0; index < productIdToExclude.length; ++index) {
      // If the product is in the list of things to exclude, then does not satisfy filters
      if (product['offerId'].indexOf(productIdToExclude[index]) !== -1) {
        return false;
      }
    }
    // Have checked the product against all the ids to exclude and it wasn't in there
    return true;
  }
  else {
    return true;
  }
}
