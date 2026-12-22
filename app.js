
var app = angular.module('nurseryApp', ['ngRoute']);

// Configure page navigation
app.config(function($routeProvider) {

    $routeProvider

        .when('/catalog', {
            templateUrl: 'views/catalog.html'
        })

        .when('/checkout', {
            templateUrl: 'views/checkout.html'
        })

        .when('/orders', {
            templateUrl: 'views/orders.html'
        })

        .otherwise({
            redirectTo: '/catalog'
        });

});

// Main application controller
app.controller('CatalogController', function($scope, $http) {

    $scope.cart = [];
    $scope.orders = [];
    $scope.order = {};

    // Load plant details from JSON
    $http.get('data/plants.json').then(function(response) {
        $scope.plants = response.data;
    });

    // Add plant to cart
    $scope.addToCart = function(plant) {

        if (plant.stock > 0) {
            $scope.cart.push(plant);
        }

    };

    // Calculate cart total
    $scope.total = function() {

        var sum = 0;

        for (var i = 0; i < $scope.cart.length; i++) {
            sum += $scope.cart[i].price;
        }

        return sum;
    };

    // Place customer order
    $scope.placeOrder = function() {

        if ($scope.cart.length === 0) {
            alert('Your cart is empty.');
            return;
        }

        $scope.orders.push({

            customer: $scope.order.name,
            phone: $scope.order.phone,
            address: $scope.order.address,
            date: $scope.order.date,
            items: $scope.cart.slice(),
            total: $scope.total(),
            status: 'Pending'

        });

        // Reduce plant stock
        for (var i = 0; i < $scope.cart.length; i++) {
            $scope.cart[i].stock--;
        }

        // Clear cart and form
        $scope.cart = [];
        $scope.order = {};

        alert('Order placed successfully!');

    };

});
