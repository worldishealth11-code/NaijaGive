const AuditLog = require("../models/AuditLog");

const createAuditLog = async ({
    actor,
    action,
    resourceType,
    resourceId,
    details
}) => {
    return await AuditLog.create({
        actor,
        action,
        resourceType,
        resourceId,
        details
    });
};

module.exports = { createAuditLog };