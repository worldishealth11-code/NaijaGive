const initializePaystackPayment = async ({
    email,
    amount,
    reference
}) => {
    try {
        const response = await fetch(
            "https://api.paystack.co/transaction/initialize",
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    amount: Math.round(amount * 100),
                    reference,
                    currency: "NGN"
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.status) {
            throw new Error(
                data.message || "Unable to initialize payment."
            );
        }

        return data.data;

    } catch (error) {
        throw error;
    }
};

module.exports = { initializePaystackPayment };